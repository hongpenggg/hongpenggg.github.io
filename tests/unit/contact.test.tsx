import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Contact } from '../../src/components/Contact';

const stubFetch = (impl: () => Promise<Response>) => {
  const fetch = vi.fn<typeof globalThis.fetch>(impl);
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

async function fillAndSend() {
  const user = userEvent.setup();
  render(<Contact />);
  await user.type(screen.getByLabelText('Name'), 'Ada');
  await user.type(screen.getByLabelText('Email'), 'ada@example.com');
  await user.type(screen.getByLabelText('Message'), 'Hello');
  await user.click(screen.getByRole('button', { name: 'Send message' }));
  return user;
}

describe('contact form', () => {
  it('posts the Formspree payload, confirms and clears the fields', async () => {
    const fetch = stubFetch(() => Promise.resolve(new Response('{}', { status: 200 })));
    await fillAndSend();

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe('https://formspree.io/f/xgveepeb');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
    expect(JSON.parse(init?.body as string)).toEqual({
      name: 'Ada',
      email: 'ada@example.com',
      message: 'Hello',
      _subject: 'Portfolio Contact: Message from Ada',
    });
    await waitFor(() => expect(screen.getByRole('status')).not.toBeEmptyDOMElement());
    expect(screen.getByLabelText('Message')).toHaveValue('');
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it.each([
    ['the server rejects it', () => Promise.resolve(new Response('{}', { status: 500 }))],
    ['the network fails', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('reports failure and keeps the draft when %s', async (_, impl) => {
    stubFetch(impl);
    await fillAndSend();

    await waitFor(() => expect(screen.getByRole('alert')).not.toBeEmptyDOMElement());
    expect(screen.getByLabelText('Message')).toHaveValue('Hello');
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });

  it('cannot be sent twice while sending', async () => {
    let finish: (r: Response) => void = () => {};
    const fetch = stubFetch(() => new Promise<Response>((resolve) => (finish = resolve)));
    const user = await fillAndSend();

    const button = screen.getByRole('button', { name: /sending/i });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(fetch).toHaveBeenCalledTimes(1);

    finish(new Response('{}'));
    await waitFor(() => expect(button).toBeEnabled());
  });

  it('does not send an incomplete form', async () => {
    const fetch = stubFetch(() => Promise.resolve(new Response('{}')));
    render(<Contact />);
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(fetch).not.toHaveBeenCalled();
  });
});

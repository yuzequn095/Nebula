import type { ChatError } from '../../../../shared/chat'

export const errorMessage: Record<ChatError, string> = {
  configuration: 'Check NEBULA_PYTHON, NEBULA_DAEDALUS_ROOT and the Gateway dependencies, then restart Nebula.',
  binding: 'Check the Qwen3-1.7B registration and local binding in Daedalus, then retry.',
  unavailable: 'Check that llama.cpp has loaded Qwen3-1.7B on port 9931, then retry.',
  timeout: 'The model timed out. Check the local server before retrying.',
  context: 'This chat exceeds the context limit. Shorten your message or start a new chat.',
  empty: 'The model returned no usable text. Edit your message or retry.',
  invalid: 'Check the selected model and message, then retry.',
  busy: 'Wait for the current request to finish, then retry.',
  bridge: 'Could not read the Gateway response. Check your local setup and retry.'
}

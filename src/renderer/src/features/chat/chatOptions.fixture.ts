import type { ChatOption } from '../../../../shared/chat'

export const model: ChatOption = {
  bindingId: 'qwen3-1.7b-llama-cpp',
  familyId: 'qwen/qwen3',
  familyName: 'Qwen3',
  modelId: 'qwen/qwen3-1.7b',
  modelName: 'Qwen3-1.7B',
  serviceId: 'llama-cpp',
  serviceName: 'llama.cpp',
  supportedEfforts: []
}

export const sibling: ChatOption = {
  ...model, bindingId: 'slot.32', modelId: 'another model', modelName: 'Another'
}

export const other: ChatOption = {
  bindingId: 'Lab:Mixed Case #7',
  familyId: 'family:42',
  familyName: 'Alpha',
  modelId: 'example/local',
  modelName: 'Local',
  serviceId: 'demo',
  serviceName: 'Test runner',
  supportedEfforts: []
}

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

export const deepseek: ChatOption = {
  bindingId: 'deepseek-v4.1-flash-1214-openrouter',
  familyId: 'deepseek/deepseek-v4',
  familyName: 'DeepSeek V4',
  modelId: 'deepseek/deepseek-v4.1-flash-1214',
  modelName: 'DeepSeek V4.1 Flash 1214',
  serviceId: 'openrouter',
  serviceName: 'OpenRouter',
  supportedEfforts: ['none', 'low', 'high', 'max']
}

export const glm: ChatOption = {
  ...deepseek,
  bindingId: 'glm-5.4-openrouter',
  familyId: 'glm',
  familyName: 'GLM',
  modelId: 'glm-5.4',
  modelName: 'GLM-5.4',
  supportedEfforts: ['low', 'high', 'max']
}

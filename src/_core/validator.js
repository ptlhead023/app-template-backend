export const validate = (data, rules) => {
  for (const [field, rule] of Object.entries(rules)) {
    const value = data[field]

    if (rule.required && (value === undefined || value === null || value === '')) {
      return `${field} zorunlu.`
    }
    if (value === undefined || value === null) continue

    if (rule.type && typeof value !== rule.type) {
      return `${field} geçersiz tür.`
    }
    if (rule.minLength && value.length < rule.minLength) {
      return `${field} en az ${rule.minLength} karakter olmalı.`
    }
    if (rule.maxLength && value.length > rule.maxLength) {
      return `${field} en fazla ${rule.maxLength} karakter olabilir.`
    }
    if (rule.min && value < rule.min) {
      return `${field} en az ${rule.min} olmalı.`
    }
    if (rule.max && value > rule.max) {
      return `${field} en fazla ${rule.max} olabilir.`
    }
    if (rule.pattern && !rule.pattern.test(value)) {
      return `${field} geçersiz format.`
    }
    if (rule.enum && !rule.enum.includes(value)) {
      return `${field} geçersiz değer.`
    }
  }
  return null
}

export const sanitize = (str) => {
  if (typeof str !== 'string') return str
  return str
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim()
}

export const sanitizeObject = (obj) => {
  const result = {}
  for (const [key, value] of Object.entries(obj)) {
    result[key] = typeof value === 'string' ? sanitize(value) : value
  }
  return result
}
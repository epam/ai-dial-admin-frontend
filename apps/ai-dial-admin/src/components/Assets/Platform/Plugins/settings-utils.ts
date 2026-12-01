const ROOT_KEYWORDS = new Set([
  '$schema',
  'title',
  'description',
  'type',
  'properties',
  'required',
  'additionalProperties',
]);
const FIELD_KEYWORDS = new Set(['type', 'title', 'description', 'enum']);

const isObject = (value: unknown): value is Record<string, unknown> =>
  value != null && typeof value === 'object' && !Array.isArray(value);

/** Only the renderer's verified, lossless subset is offered as a form. */
export const canRenderSettingsForm = (schema: Record<string, unknown>, value: Record<string, unknown>): boolean => {
  if (
    schema.type !== 'object' ||
    !isObject(schema.properties) ||
    !Object.keys(schema.properties).length ||
    Object.keys(schema).some((key) => !ROOT_KEYWORDS.has(key)) ||
    ['$schema', 'title', 'description'].some((key) => schema[key] !== undefined && typeof schema[key] !== 'string') ||
    (schema.required !== undefined &&
      (!Array.isArray(schema.required) || schema.required.some((item: unknown) => typeof item !== 'string'))) ||
    (schema.additionalProperties !== undefined && typeof schema.additionalProperties !== 'boolean')
  ) {
    return false;
  }

  return Object.entries(schema.properties).every(([name, property]) => {
    if (
      !isObject(property) ||
      Object.keys(property).some((key) => !FIELD_KEYWORDS.has(key)) ||
      ['title', 'description'].some((key) => property[key] !== undefined && typeof property[key] !== 'string')
    ) {
      return false;
    }

    const hasValue = Object.hasOwn(value, name);
    if (property.type === 'boolean') {
      // An absent boolean is displayed as false by the renderer, so it cannot be distinguished from false.
      return property.enum === undefined && hasValue && typeof value[name] === 'boolean';
    }
    if (property.type !== 'string' || (hasValue && typeof value[name] !== 'string')) return false;
    if (property.enum === undefined) return true;
    if (
      !Array.isArray(property.enum) ||
      !property.enum.length ||
      property.enum.some((item) => typeof item !== 'string')
    ) {
      return false;
    }
    return !hasValue || property.enum.includes(value[name]);
  });
};

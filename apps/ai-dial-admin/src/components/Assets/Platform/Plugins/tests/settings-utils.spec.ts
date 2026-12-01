import { describe, expect, test } from 'vitest';

import { canRenderSettingsForm } from '@/src/components/Assets/Platform/Plugins/settings-utils';

const schema = { type: 'object', properties: { name: { type: 'string' } } };

describe('canRenderSettingsForm', () => {
  test('accepts flat string fields with supported metadata and unknown stored values', () => {
    expect(
      canRenderSettingsForm(
        { ...schema, $schema: 'draft-07', title: 'Settings', required: ['name'], additionalProperties: false },
        { name: 'x', unknown: { deep: true } },
      ),
    ).toBe(true);
  });

  test.each([
    {},
    { type: 'object', properties: {} },
    { type: 'object', properties: [] },
    { ...schema, required: [5] },
    { ...schema, additionalProperties: {} },
    { ...schema, $ref: '#/definitions/a' },
    { ...schema, title: {} },
    { type: 'object', properties: { name: { type: 'string', description: [] } } },
    { type: 'object', properties: { name: { type: 'string', default: 'example' } } },
    { type: 'object', properties: { name: true } },
    { type: 'object', properties: { name: { type: ['string', 'null'] } } },
  ])('rejects an unverified schema %#', (candidate) => {
    expect(canRenderSettingsForm(candidate, {})).toBe(false);
  });

  test('accepts representable boolean and enumerated string fields', () => {
    const fields = {
      type: 'object',
      properties: { enabled: { type: 'boolean' }, mode: { type: 'string', enum: ['a', 'b'] } },
    };
    expect(canRenderSettingsForm(fields, { enabled: false, mode: 'a' })).toBe(true);
    expect(canRenderSettingsForm(fields, { mode: 'a' })).toBe(false);
    expect(canRenderSettingsForm(fields, { enabled: false, mode: 'other' })).toBe(false);
    expect(canRenderSettingsForm(fields, { enabled: 'false', mode: 'a' })).toBe(false);
    expect(canRenderSettingsForm({ type: 'object', properties: { mode: { type: 'string', enum: [0] } } }, {})).toBe(
      false,
    );
  });

  test('rejects a stored declared value that the string control cannot represent', () => {
    expect(canRenderSettingsForm(schema, { name: null })).toBe(false);
    expect(canRenderSettingsForm(schema, { name: 1 })).toBe(false);
    expect(canRenderSettingsForm(schema, {})).toBe(true);
  });
});

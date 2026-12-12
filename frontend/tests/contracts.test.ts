import { expect, test } from 'vitest'
import Ajv from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import api from '../../contracts/openapi.json'
import data from '../../contracts/synthetic.json'

const ajv = new Ajv({ strict: false, validateFormats: true })
addFormats(ajv)
function schema(name: keyof typeof api.components.schemas) {
  return ajv.compile({ components: api.components, $ref: '#/components/schemas/' + name })
}
const validateScan = schema('Scan')

test.each(data.cases)('$name', ({ changes, control, remove, valid }) => {
  const scan = structuredClone({ ...data.base, ...changes })
  Object.assign(scan.controls[0], control)
  for (const field of remove) {
    if (field.startsWith('controls.0.')) Reflect.deleteProperty(scan.controls[0], field.slice(11))
    else Reflect.deleteProperty(scan, field)
  }
  expect(validateScan(scan)).toBe(valid)
  if (remove.some(field => field === 'schemaVersion')) {
    expect(validateScan.errors?.some(e => e.params.missingProperty === 'schemaVersion')).toBe(true)
  }
})

test.each(['account', 'role', 'owner'])('reject %s', field => {
  expect(schema('Start')({ [field]: 'synthetic' })).toBe(false)
  expect(schema('AnalysisInput')({ findingId: 'sample', [field]: 'synthetic' })).toBe(false)
})

test('comparison and fallback examples', () => {
  expect(data.comparisons).toEqual(['UNKNOWN', 'ERROR'].map(current =>
    ({ previous: 'FAIL', current, result: 'UNVERIFIED' })))
  expect(schema('Analysis')(data.fallback.analysis)).toBe(true)
  expect(data.fallback.analysis.source).toBe('LOCAL')
  expect(data.fallback.before).toEqual(data.fallback.after)
})

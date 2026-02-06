import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected')

  // ── Primitives / Gray ──
  const grayResult = await agent.send('CREATE_VARIABLE_COLLECTION', {
    name: 'Primitives / Gray',
    variables: [
      { name: 'gray-50',  type: 'COLOR', value: '#F9FAFB' },
      { name: 'gray-100', type: 'COLOR', value: '#F3F4F6' },
      { name: 'gray-200', type: 'COLOR', value: '#E5E7EB' },
      { name: 'gray-300', type: 'COLOR', value: '#D1D5DB' },
      { name: 'gray-400', type: 'COLOR', value: '#9CA3AF' },
      { name: 'gray-500', type: 'COLOR', value: '#6B7280' },
      { name: 'gray-600', type: 'COLOR', value: '#4B5563' },
      { name: 'gray-700', type: 'COLOR', value: '#374151' },
      { name: 'gray-800', type: 'COLOR', value: '#1F2937' },
      { name: 'gray-850', type: 'COLOR', value: '#18202F' },
      { name: 'gray-900', type: 'COLOR', value: '#111827' },
      { name: 'gray-950', type: 'COLOR', value: '#0B0F19' },
    ],
  })
  console.log('Gray:', grayResult.variables.length, 'variables')

  // ── Primitives / Blue ──
  const blueResult = await agent.send('CREATE_VARIABLE_COLLECTION', {
    name: 'Primitives / Blue',
    variables: [
      { name: 'blue-50',  type: 'COLOR', value: '#EFF6FF' },
      { name: 'blue-100', type: 'COLOR', value: '#DBEAFE' },
      { name: 'blue-200', type: 'COLOR', value: '#BFDBFE' },
      { name: 'blue-300', type: 'COLOR', value: '#93C5FD' },
      { name: 'blue-400', type: 'COLOR', value: '#60A5FA' },
      { name: 'blue-500', type: 'COLOR', value: '#3B82F6' },
      { name: 'blue-600', type: 'COLOR', value: '#2563EB' },
      { name: 'blue-700', type: 'COLOR', value: '#1D4ED8' },
      { name: 'blue-800', type: 'COLOR', value: '#1E40AF' },
      { name: 'blue-900', type: 'COLOR', value: '#1E3A8A' },
    ],
  })
  console.log('Blue:', blueResult.variables.length, 'variables')

  // ── Primitives / Status ──
  const statusResult = await agent.send('CREATE_VARIABLE_COLLECTION', {
    name: 'Primitives / Status',
    variables: [
      { name: 'green-400', type: 'COLOR', value: '#4ADE80' },
      { name: 'green-500', type: 'COLOR', value: '#22C55E' },
      { name: 'green-600', type: 'COLOR', value: '#16A34A' },
      { name: 'green-900', type: 'COLOR', value: '#14532D' },
      { name: 'amber-400', type: 'COLOR', value: '#FBBF24' },
      { name: 'amber-500', type: 'COLOR', value: '#F59E0B' },
      { name: 'amber-600', type: 'COLOR', value: '#D97706' },
      { name: 'amber-900', type: 'COLOR', value: '#78350F' },
      { name: 'red-400',   type: 'COLOR', value: '#F87171' },
      { name: 'red-500',   type: 'COLOR', value: '#EF4444' },
      { name: 'red-600',   type: 'COLOR', value: '#DC2626' },
      { name: 'red-900',   type: 'COLOR', value: '#7F1D1D' },
    ],
  })
  console.log('Status:', statusResult.variables.length, 'variables')

  // ── Semantic Tokens ──
  const semanticResult = await agent.send('CREATE_VARIABLE_COLLECTION', {
    name: 'Semantic / Dark',
    variables: [
      { name: 'bg/primary',       type: 'COLOR', value: '#0B0F19' },
      { name: 'bg/secondary',     type: 'COLOR', value: '#111827' },
      { name: 'bg/tertiary',      type: 'COLOR', value: '#1F2937' },
      { name: 'bg/inverse',       type: 'COLOR', value: '#F9FAFB' },
      { name: 'text/primary',     type: 'COLOR', value: '#F9FAFB' },
      { name: 'text/secondary',   type: 'COLOR', value: '#D1D5DB' },
      { name: 'text/muted',       type: 'COLOR', value: '#6B7280' },
      { name: 'text/inverse',     type: 'COLOR', value: '#0B0F19' },
      { name: 'border/default',   type: 'COLOR', value: '#1F2937' },
      { name: 'border/strong',    type: 'COLOR', value: '#374151' },
      { name: 'accent/default',   type: 'COLOR', value: '#3B82F6' },
      { name: 'accent/hover',     type: 'COLOR', value: '#2563EB' },
      { name: 'accent/muted',     type: 'COLOR', value: '#1E3A8A' },
      { name: 'status/success',   type: 'COLOR', value: '#22C55E' },
      { name: 'status/warning',   type: 'COLOR', value: '#F59E0B' },
      { name: 'status/error',     type: 'COLOR', value: '#EF4444' },
    ],
  })
  console.log('Semantic:', semanticResult.variables.length, 'variables')

  // ── Spacing ──
  const spacingResult = await agent.send('CREATE_VARIABLE_COLLECTION', {
    name: 'Spacing',
    variables: [
      { name: 'spacing/2',  type: 'FLOAT', value: 2 },
      { name: 'spacing/4',  type: 'FLOAT', value: 4 },
      { name: 'spacing/8',  type: 'FLOAT', value: 8 },
      { name: 'spacing/12', type: 'FLOAT', value: 12 },
      { name: 'spacing/16', type: 'FLOAT', value: 16 },
      { name: 'spacing/20', type: 'FLOAT', value: 20 },
      { name: 'spacing/24', type: 'FLOAT', value: 24 },
      { name: 'spacing/32', type: 'FLOAT', value: 32 },
      { name: 'spacing/40', type: 'FLOAT', value: 40 },
      { name: 'spacing/48', type: 'FLOAT', value: 48 },
      { name: 'spacing/64', type: 'FLOAT', value: 64 },
    ],
  })
  console.log('Spacing:', spacingResult.variables.length, 'variables')

  // ── Border Radius ──
  const radiusResult = await agent.send('CREATE_VARIABLE_COLLECTION', {
    name: 'Radius',
    variables: [
      { name: 'radius/none', type: 'FLOAT', value: 0 },
      { name: 'radius/sm',   type: 'FLOAT', value: 4 },
      { name: 'radius/md',   type: 'FLOAT', value: 8 },
      { name: 'radius/lg',   type: 'FLOAT', value: 12 },
      { name: 'radius/xl',   type: 'FLOAT', value: 16 },
      { name: 'radius/full', type: 'FLOAT', value: 9999 },
    ],
  })
  console.log('Radius:', radiusResult.variables.length, 'variables')

  await agent.notify('All design token variables created!')
  console.log('\nDone! All variables are now in your Figma file.')
  agent.disconnect()
}

main().catch(console.error)

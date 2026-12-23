import { expect, test } from 'vitest'
import { buildFallbackPack } from '@/components/islands/HpcBatchStudio'

// The script the page writes when the engine cannot be reached keeps NCI's queue limits, as the engine's does.
test.each([
  ['dgxa100', 1, 16, 72],
  ['dgxa100', 8, 128, 576],
  ['gpuvolta', 4, 48, 144],
  ['gpuhopper', 4, 48, 360],
])('%s with %i GPUs asks for %i CPUs', (queue, gpus, cpus, suPerHour) => {
  const pack = buildFallbackPack('gadi', '1b', 'ab12', queue, gpus, 2)
  expect(pack.job_script).toContain(`#PBS -l ncpus=${cpus}\n`)
  expect(pack.estimated_su).toBe(suPerHour * 2)
  expect(pack.job_script).toContain('-m nothingup.cli train')
})

test('a two-node job is shorter, is not standalone, and cannot outgrow the queue', () => {
  const pack = buildFallbackPack('gadi', '3b', 'ab12', 'dgxa100', 64, 48)
  expect([pack.total_devices, pack.nodes, pack.walltime]).toEqual([16, 2, '05:00:00'])
  expect(pack.job_script).not.toContain('--standalone')
})

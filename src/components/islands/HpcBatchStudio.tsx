// National Australian Supercomputer Batch Studio (NCI Gadi & Pawsey Setonix).
// Generates ready-to-submit PBS Pro (`voyage.pbs` for air-gapped NCI Gadi NVIDIA A100/V100/H100) and Slurm
// (`voyage.slurm` for Pawsey Setonix HPE Cray EX AMD Instinct MI250X ROCm + Slingshot-11) batch & data-mover scripts,
// calling `POST /api/factory/hpc/script` when live with a deterministic client-side fallback for static builds.

import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Server, Terminal } from 'lucide-react';
import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';

type HpcTargetId = 'gadi' | 'setonix';
type ModelClassKey = '70m' | '500m' | '1b' | '3b';

interface HpcScriptPack {
  target: HpcTargetId;
  target_name: string;
  scheduler: string;
  runtime: string;
  air_gapped_compute: boolean;
  project: string;
  queue: string;
  gpu_model: string;
  device_unit: string;
  nodes: number;
  devices_per_node: number;
  total_devices: number;
  walltime: string;
  walltime_hours: number;
  estimated_su: number;
  run_id: string;
  script_filename: string;
  job_script: string;
  stage_filename: string;
  stage_script: string;
  cli_bundle_cmd: string;
  cli_fold_cmd: string;
}

const QUEUES_BY_TARGET: Record<
  HpcTargetId,
  readonly { id: string; label: string; gpuModel: string; perNode: number; suRate: number; unit: string }[]
> = {
  gadi: [
    { id: 'dgxa100', label: 'dgxa100 · 8× NVIDIA A100 80GB', gpuModel: 'NVIDIA A100 80GB', perNode: 8, suRate: 45, unit: 'GPU' },
    { id: 'gpuvolta', label: 'gpuvolta · 4× NVIDIA V100 32GB', gpuModel: 'NVIDIA V100 32GB', perNode: 4, suRate: 36, unit: 'GPU' },
    { id: 'gpuhopper', label: 'gpuhopper · 4× NVIDIA H100 80GB', gpuModel: 'NVIDIA H100 80GB', perNode: 4, suRate: 72, unit: 'GPU' },
  ],
  setonix: [
    {
      id: 'gpu',
      label: 'gpu · AMD Instinct MI250X (8 GCDs / 4 cards per blade)',
      gpuModel: 'AMD Instinct MI250X (64GB HBM2e / GCD)',
      perNode: 8,
      suRate: 64,
      unit: 'GCD',
    },
    {
      id: 'gpu-dev',
      label: 'gpu-dev · MI250X Fast Debug Partition (<= 2h)',
      gpuModel: 'AMD Instinct MI250X (64GB HBM2e / GCD)',
      perNode: 8,
      suRate: 64,
      unit: 'GCD',
    },
  ],
};

function buildFallbackPack(
  target: HpcTargetId,
  modelClass: ModelClassKey,
  projectRaw: string,
  queueRaw: string,
  devicesRaw: number,
  hoursRaw: number,
): HpcScriptPack {
  const queues = QUEUES_BY_TARGET[target];
  const q = queues.find((x) => x.id === queueRaw) ?? queues[0];
  const proj = (projectRaw.trim() || (target === 'gadi' ? 'iu98' : 'pawsey1001')).replace(/[^A-Za-z0-9_-]/g, '');
  let devs = Math.max(1, Math.round(devicesRaw || 2));
  if (target === 'setonix' && devs > 1 && devs % 2 !== 0) devs += 1;
  const nodes = devs > q.perNode ? Math.ceil(devs / q.perNode) : 1;
  const devsPerNode = nodes > 1 ? q.perNode : devs;
  const totalDevs = nodes * devsPerNode;
  const maxH = q.id === 'gpu-dev' ? 2 : 24;
  const hours = Math.max(0.5, Math.min(maxH, Number(hoursRaw) || 4));
  const totalSec = Math.round(hours * 3600);
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const walltime = `${hh}:${mm}:00`;
  const estSu = Math.round(totalDevs * hours * q.suRate * 10) / 10;
  const fakeRid = `${modelClass}0au0hpc0${target}0000000000000000000000`.slice(0, 40);
  const runName = `${modelClass}@sovereign-hpc`;

  if (target === 'gadi') {
    const ncpus = totalDevs * 12;
    const memGb = totalDevs * (q.id === 'gpuvolta' ? 95 : 62);
    const workRoot = `/scratch/${proj}/$USER/thorp`;
    const runDir = `${workRoot}/runs/${fakeRid}`;
    const jobScript = [
      '#!/bin/bash',
      `# Nothing Up · NCI Gadi PBS Pro Voyage (${runName})`,
      `#PBS -P ${proj}`,
      `#PBS -q ${q.id}`,
      `#PBS -N thorp-${modelClass}`,
      `#PBS -l ncpus=${ncpus}`,
      `#PBS -l ngpus=${totalDevs}`,
      `#PBS -l mem=${memGb}GB`,
      '#PBS -l jobfs=100GB',
      `#PBS -l walltime=${walltime}`,
      `#PBS -l storage=scratch/${proj}+gdata/${proj}`,
      '#PBS -l wd',
      '#PBS -j oe',
      '',
      'set -euo pipefail',
      'module load singularity',
      `export WORK_ROOT="${workRoot}"`,
      `export RUN_DIR="${runDir}"`,
      'export THORP_BACKEND=torch THORP_SHIP_LOG=1 THORP_LEDGER="$RUN_DIR/ship.sqlite"',
      'export HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 WANDB_MODE=offline',
      'cd "$RUN_DIR"',
      `singularity exec --nv --bind "/scratch/${proj},/g/data/${proj},$PBS_JOBFS:/tmp" \\`,
      `  "$WORK_ROOT/containers/thorp-box.sif" \\`,
      `  torchrun --standalone --nnodes=${nodes} --nproc_per_node=${devsPerNode} -m thorp run "$RUN_DIR/spec.json"`,
    ].join('\n');
    const stageScript = [
      '#!/bin/bash',
      '# Run on gadi-dm.nci.org.au (outbound internet enabled on Data-Mover nodes only)',
      'set -euo pipefail',
      'module load singularity',
      `mkdir -p "/scratch/${proj}/$USER/thorp/containers" "/scratch/${proj}/$USER/thorp/runs/${fakeRid}"`,
      `singularity pull "/scratch/${proj}/$USER/thorp/containers/thorp-box.sif" docker://ghcr.io/demitonapp/thorp-box:latest`,
    ].join('\n');
    return {
      target,
      target_name: 'NCI Australia · Gadi',
      scheduler: 'pbs',
      runtime: 'cuda',
      air_gapped_compute: true,
      project: proj,
      queue: q.id,
      gpu_model: q.gpuModel,
      device_unit: q.unit,
      nodes,
      devices_per_node: devsPerNode,
      total_devices: totalDevs,
      walltime,
      walltime_hours: hours,
      estimated_su: estSu,
      run_id: fakeRid,
      script_filename: 'voyage.pbs',
      job_script: jobScript,
      stage_filename: 'stage_data_mover.sh',
      stage_script: stageScript,
      cli_bundle_cmd: `thorp hpc bundle ${modelClass} --target gadi --project ${proj} --queue ${q.id} --devices ${totalDevs} --hours ${hours} --out ./hpc-gadi-${modelClass}`,
      cli_fold_cmd: `thorp hpc fold ./home-gadi-${modelClass}`,
    };
  }

  const gpuAcct = proj.endsWith('-gpu') ? proj : `${proj}-gpu`;
  const baseProj = proj.endsWith('-gpu') ? proj.slice(0, -4) : proj;
  const workRoot = `/scratch/${baseProj}/$USER/thorp`;
  const runDir = `${workRoot}/runs/${fakeRid}`;
  const jobScript = [
    '#!/bin/bash -l',
    `# Nothing Up · Pawsey Setonix HPE Cray EX Slurm Voyage (${runName} · AMD MI250X ROCm)`,
    `#SBATCH --account=${gpuAcct}`,
    `#SBATCH --partition=${q.id}`,
    `#SBATCH --job-name=thorp-${modelClass}`,
    `#SBATCH --nodes=${nodes}`,
    `#SBATCH --ntasks=${totalDevs}`,
    `#SBATCH --ntasks-per-node=${devsPerNode}`,
    `#SBATCH --gpus-per-node=${devsPerNode}`,
    '#SBATCH --cpus-per-task=8',
    ...(devsPerNode === 8 ? ['#SBATCH --exclusive'] : [`#SBATCH --mem=${devsPerNode * 28}G`]),
    `#SBATCH --time=${walltime}`,
    '',
    'set -euo pipefail',
    'module load singularity/4.1.0-slurm || module load singularity',
    'export MPICH_GPU_SUPPORT_ENABLED=1 NCCL_NET_GDR_LEVEL=PHB FI_CXI_ATS=0 HSA_FORCE_FINE_GRAIN_PCIE=1',
    'export MIOPEN_USER_DB_PATH="/tmp/miopen-${USER}-${SLURM_JOB_ID}"',
    'export MIOPEN_CUSTOM_CACHE_DIR="/tmp/miopen-cache-${USER}-${SLURM_JOB_ID}"',
    'mkdir -p "$MIOPEN_USER_DB_PATH" "$MIOPEN_CUSTOM_CACHE_DIR"',
    `export RUN_DIR="${runDir}"`,
    'export THORP_BACKEND=torch THORP_SHIP_LOG=1 THORP_LEDGER="$RUN_DIR/ship.sqlite" HF_HUB_OFFLINE=1',
    'export MASTER_ADDR=$(scontrol show hostnames "$SLURM_JOB_NODELIST" | head -n 1) MASTER_PORT=29500',
    `srun -N ${nodes} -n ${totalDevs} --ntasks-per-node=${devsPerNode} --cpus-per-task=8 --gpus-per-task=1 --gpu-bind=closest \\`,
    `  singularity exec --rocm --bind "/scratch/${baseProj}:/scratch/${baseProj},/tmp:/tmp" \\`,
    `  "${workRoot}/containers/thorp-rocm.sif" python3 -m thorp run "$RUN_DIR/spec.json"`,
  ].join('\n');
  const stageScript = [
    '#!/bin/bash',
    '# Run on setonix.pawsey.org.au or data-mover.pawsey.org.au before sbatch',
    'set -euo pipefail',
    'module load singularity/4.1.0-slurm || module load singularity',
    `mkdir -p "/scratch/${baseProj}/$USER/thorp/containers" "/scratch/${baseProj}/$USER/thorp/runs/${fakeRid}"`,
    `singularity pull "/scratch/${baseProj}/$USER/thorp/containers/thorp-rocm.sif" docker://rocm/pytorch:rocm6.2.4_ubuntu22.04_py3.10_pytorch_release_2.4.0`,
  ].join('\n');
  return {
    target,
    target_name: 'Pawsey Supercomputing Centre · Setonix',
    scheduler: 'slurm',
    runtime: 'rocm',
    air_gapped_compute: false,
    project: proj,
    queue: q.id,
    gpu_model: q.gpuModel,
    device_unit: q.unit,
    nodes,
    devices_per_node: devsPerNode,
    total_devices: totalDevs,
    walltime,
    walltime_hours: hours,
    estimated_su: estSu,
    run_id: fakeRid,
    script_filename: 'voyage.slurm',
    job_script: jobScript,
    stage_filename: 'stage_data_mover.sh',
    stage_script: stageScript,
    cli_bundle_cmd: `thorp hpc bundle ${modelClass} --target setonix --project ${proj} --queue ${q.id} --devices ${totalDevs} --hours ${hours} --out ./hpc-setonix-${modelClass}`,
    cli_fold_cmd: `thorp hpc fold ./home-setonix-${modelClass}`,
  };
}

export default function HpcBatchStudio() {
  const [target, setTarget] = useState<HpcTargetId>('gadi');
  const [modelClass, setModelClass] = useState<ModelClassKey>('1b');
  const [project, setProject] = useState<string>('iu98');
  const [queue, setQueue] = useState<string>('dgxa100');
  const [devices, setDevices] = useState<number>(8);
  const [hours, setHours] = useState<number>(4);
  const [activeTab, setActiveTab] = useState<'job' | 'stage'>('job');
  const [livePack, setLivePack] = useState<HpcScriptPack | null>(null);
  const [copied, setCopied] = useState(false);

  const switchTarget = (next: HpcTargetId) => {
    setTarget(next);
    if (next === 'gadi') {
      setQueue('dgxa100');
      if (project === 'pawsey1001' || project.startsWith('pawsey')) setProject('iu98');
    } else {
      setQueue('gpu');
      if (project === 'iu98') setProject('pawsey1001');
    }
  };

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetch('/api/factory/hpc/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target,
          model_class: modelClass,
          project,
          queue,
          devices,
          walltime_hours: hours,
        }),
      })
        .then((r) => (r.ok ? (r.json() as Promise<HpcScriptPack & { ok?: boolean }>) : null))
        .then((data) => {
          if (!cancelled && data && data.job_script) setLivePack(data);
        })
        .catch(() => {
          if (!cancelled) setLivePack(null);
        });
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [target, modelClass, project, queue, devices, hours]);

  const pack = useMemo(
    () => livePack ?? buildFallbackPack(target, modelClass, project, queue, devices, hours),
    [livePack, target, modelClass, project, queue, devices, hours],
  );

  const shownScript = activeTab === 'job' ? pack.job_script : pack.stage_script;
  const shownFilename = activeTab === 'job' ? pack.script_filename : pack.stage_filename;

  const copyScript = () => {
    navigator.clipboard?.writeText(shownScript).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  const downloadScript = () => {
    const blob = new Blob([shownScript], { type: 'text/x-shellscript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = shownFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="hpc-batch-studio" className={cardCls(false, 'panel')} style={{ marginTop: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Server size={18} aria-hidden="true" />
            <h2 style={{ margin: 0 }}>
              National Supercomputer Batch Studio{' '}
              <span className="note">NCI Gadi (PBS Pro · CUDA) &amp; Pawsey Setonix (Slurm · AMD MI250X ROCm)</span>
            </h2>
          </div>
          <p className="s" style={{ margin: '6px 0 0' }}>
            Have an <b>NCMAS</b>, <b>University Partner Share</b>, or <b>Adapter / Uptake</b> grant? Generate an
            air-gap-safe rootless Singularity batch pack with offline SQLite ship logging (<code>THORP_SHIP_LOG=1</code>
            ) and fold finished checkpoints straight back into Nothing Up.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={btnCls(target === 'gadi' ? 'default' : 'outline')}
            onClick={() => switchTarget('gadi')}
          >
            NCI Gadi (Canberra · PBS)
          </button>
          <button
            type="button"
            className={btnCls(target === 'setonix' ? 'default' : 'outline')}
            onClick={() => switchTarget('setonix')}
          >
            Pawsey Setonix (Perth · Slurm)
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: 10,
          marginTop: 14,
        }}
      >
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="s">{target === 'gadi' ? 'NCI Project Code (-P)' : 'Pawsey Project (--account)'}</span>
          <input
            type="text"
            value={project}
            onChange={(e) => setProject(e.target.value)}
            placeholder={target === 'gadi' ? 'iu98' : 'pawsey1001'}
            style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
          />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="s">{target === 'gadi' ? 'PBS Queue (-q)' : 'Slurm Partition'}</span>
          <Select
            value={queue}
            onChange={(e) => setQueue(e.target.value)}
            style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
          >
            {QUEUES_BY_TARGET[target].map((q) => (
              <option key={q.id} value={q.id}>
                {q.label}
              </option>
            ))}
          </Select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="s">Model Class</span>
          <Select
            value={modelClass}
            onChange={(e) => {
              const cls = e.target.value as ModelClassKey;
              setModelClass(cls);
              setDevices(cls === '70m' ? 2 : cls === '500m' ? 4 : cls === '1b' ? 8 : 16);
            }}
            style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
          >
            <option value="70m">Edith Cowan · 70M (Edge)</option>
            <option value="500m">Fred Emery · 500M</option>
            <option value="1b">Sovereign · 1B (On-Premise)</option>
            <option value="3b">Sovereign · 3B (Multi-Node)</option>
          </Select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="s">{target === 'gadi' ? 'NVIDIA GPUs' : 'AMD MI250X GCDs (2 / card)'}</span>
          <input
            type="number"
            min={1}
            max={64}
            step={target === 'setonix' ? 2 : 1}
            value={devices}
            onChange={(e) => setDevices(Math.max(1, Number(e.target.value) || 1))}
            style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
          />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="s">Walltime (hours)</span>
          <input
            type="number"
            min={0.5}
            max={queue === 'gpu-dev' ? 2 : 48}
            step={0.5}
            value={hours}
            onChange={(e) => setHours(Math.max(0.5, Number(e.target.value) || 1))}
            style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
          />
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
        <span className={pillCls('good')}>
          {pack.nodes} node{pack.nodes > 1 ? 's' : ''} · {pack.total_devices} × {pack.device_unit}
        </span>
        <span className={pillCls('')}>~{pack.estimated_su.toLocaleString()} Service Units (SU)</span>
        <span className={pillCls('')}>
          {target === 'gadi'
            ? 'Air-gapped compute · stage via gadi-dm'
            : 'ROCm SDPA + BF16 · node-local /tmp MIOpen DB · Slingshot-11'}
        </span>
      </div>

      <div className="bay" style={{ marginTop: 14, padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={btnCls(activeTab === 'job' ? 'default' : 'outline')}
              style={{ padding: '4px 10px', fontSize: '0.82rem' }}
              onClick={() => setActiveTab('job')}
            >
              1 · {pack.script_filename} ({target === 'gadi' ? 'qsub' : 'sbatch'})
            </button>
            <button
              type="button"
              className={btnCls(activeTab === 'stage' ? 'default' : 'outline')}
              style={{ padding: '4px 10px', fontSize: '0.82rem' }}
              onClick={() => setActiveTab('stage')}
            >
              2 · {pack.stage_filename} ({target === 'gadi' ? 'gadi-dm pull' : 'setonix stage'})
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={btnCls('outline')}
              style={{ padding: '4px 10px', fontSize: '0.82rem' }}
              onClick={copyScript}
            >
              {copied ? <Check size={13} style={{ display: 'inline', marginRight: 4 }} /> : <Copy size={13} style={{ display: 'inline', marginRight: 4 }} />}
              {copied ? 'Copied' : `Copy ${shownFilename}`}
            </button>
            <button
              type="button"
              className={btnCls('outline')}
              style={{ padding: '4px 10px', fontSize: '0.82rem' }}
              onClick={downloadScript}
            >
              <Download size={13} style={{ display: 'inline', marginRight: 4 }} />
              Download
            </button>
          </div>
        </div>

        <pre
          className="mono"
          style={{
            margin: 0,
            fontSize: '0.78rem',
            lineHeight: 1.45,
            overflowX: 'auto',
            maxHeight: 330,
          }}
        >
          {shownScript}
        </pre>

        <div
          className="s"
          style={{
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid var(--line)',
            display: 'grid',
            gap: 4,
          }}
        >
          <div>
            <Terminal size={13} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
            <b>Export full offline bundle:</b> <code className="mono">{pack.cli_bundle_cmd}</code>
          </div>
          <div>
            <Terminal size={13} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
            <b>Fold completed SQLite ledger &amp; checkpoints home:</b> <code className="mono">{pack.cli_fold_cmd}</code>
          </div>
        </div>
      </div>
    </section>
  );
}

// National Australian Supercomputer Batch Studio (NCI Gadi & Pawsey Setonix).
// Generates ready-to-submit PBS Pro (`train.pbs` for air-gapped NCI Gadi NVIDIA A100/V100/H200) and Slurm
// (`train.slurm` for Pawsey Setonix HPE Cray EX AMD Instinct MI250X ROCm + Slingshot-11) batch & data-mover scripts,
// calling `POST /api/factory/hpc/script` when live with a deterministic client-side fallback for static builds.

import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Download, Server, Terminal } from 'lucide-react';
import { api } from '@/lib/api';
import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';

type HpcTargetId = 'gadi' | 'setonix';
type ModelClassKey = '100m' | '500m' | '1b' | '3b';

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

interface HpcQueue {
  id: string;
  label: string;
  gpuModel: string;
  perNode: number;
  suRate: number;
  unit: string;
  cpus: number;
  /** [up to this many devices, longest walltime in hours]; the last entry is the largest job offered */
  tiers: readonly (readonly [number, number])[];
}

// The engine's figures (viable/s1_operations/hpc.py), for when it cannot be reached. Gadi's are NCI's "Queue Limits";
// suRate is the queue's charge per CPU-hour times its CPUs per GPU.
const QUEUES_BY_TARGET: Record<HpcTargetId, readonly HpcQueue[]> = {
  gadi: [
    { id: 'dgxa100', label: 'dgxa100 · 8× A100 80GB', gpuModel: 'NVIDIA A100 80GB', perNode: 8, suRate: 72, unit: 'GPU', cpus: 16, tiers: [[8, 48], [16, 5]] },
    { id: 'gpuvolta', label: 'gpuvolta · 4× V100 32GB', gpuModel: 'NVIDIA V100 32GB', perNode: 4, suRate: 36, unit: 'GPU', cpus: 12, tiers: [[8, 48], [16, 24], [64, 5]] },
    { id: 'gpuhopper', label: 'gpuhopper · 4× H200 141GB', gpuModel: 'NVIDIA H200 141GB', perNode: 4, suRate: 90, unit: 'GPU', cpus: 12, tiers: [[8, 48], [16, 24], [60, 5]] },
  ],
  setonix: [
    {
      id: 'gpu',
      label: 'gpu · MI250X (8 GCDs / blade)',
      gpuModel: 'AMD Instinct MI250X (64GB HBM2e / GCD)',
      perNode: 8,
      suRate: 64,
      unit: 'GCD',
      cpus: 8,
      tiers: [[64, 24]],
    },
    {
      id: 'gpu-dev',
      label: 'gpu-dev · MI250X Debug (<= 2h)',
      gpuModel: 'AMD Instinct MI250X (64GB HBM2e / GCD)',
      perNode: 8,
      suRate: 64,
      unit: 'GCD',
      cpus: 8,
      tiers: [[64, 2]],
    },
  ],
};

/** The longest walltime a queue gives a job of this many devices. */
const maxHours = (q: HpcQueue, devices: number): number => (q.tiers.find(([most]) => devices <= most) ?? q.tiers[q.tiers.length - 1])[1];
const maxDevices = (q: HpcQueue): number => q.tiers[q.tiers.length - 1][0];

export function buildFallbackPack(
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
  let devs = Math.min(maxDevices(q), Math.max(1, Math.round(devicesRaw || 2)));
  if (target === 'setonix' && devs > 1 && devs % 2 !== 0) devs += 1;
  const nodes = devs > q.perNode ? Math.ceil(devs / q.perNode) : 1;
  const devsPerNode = nodes > 1 ? q.perNode : devs;
  const totalDevs = nodes * devsPerNode;
  const hours = Math.max(0.5, Math.min(maxHours(q, totalDevs), Number(hoursRaw) || 4));
  const totalSec = Math.round(hours * 3600);
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const walltime = `${hh}:${mm}:00`;
  const estSu = Math.round(totalDevs * hours * q.suRate * 10) / 10;
  const fakeRid = `${modelClass}0au0hpc0${target}0000000000000000000000`.slice(0, 40);
  const runName = `${modelClass}@sovereign-hpc`;

  if (target === 'gadi') {
    const ncpus = totalDevs * q.cpus;
    const memGb = totalDevs * (q.id === 'gpuvolta' ? 95 : q.id === 'gpuhopper' ? 120 : 62);
    const venv = '/root/nothingup/.venv/bin';
    const workRoot = `/scratch/${proj}/$USER/nothingup`;
    const runDir = `${workRoot}/runs/${fakeRid}`;
    const jobScript = [
      '#!/bin/bash',
      `# Nothing Up · NCI Gadi PBS Pro Training Run (${runName})`,
      `#PBS -P ${proj}`,
      `#PBS -q ${q.id}`,
      `#PBS -N nothingup-${modelClass}`,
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
      'export NOTHINGUP_BACKEND=torch NOTHINGUP_RUN_LOG=1 NOTHINGUP_LEDGER="$RUN_DIR/run.sqlite"',
      'export PYTHONPATH="$RUN_DIR/src"',
      'export HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 WANDB_MODE=offline',
      'cd "$RUN_DIR"',
      ...(nodes > 1 ? ['module load openmpi', 'MASTER_ADDR=$(head -n 1 "$PBS_NODEFILE")', 'mpirun --map-by ppr:1:node \\'] : []),
      `singularity exec --nv --bind "/scratch/${proj},/g/data/${proj},$PBS_JOBFS:/tmp" \\`,
      `  "$WORK_ROOT/containers/nothingup-cuda.sif" \\`,
      nodes > 1
        ? `  ${venv}/torchrun --nnodes=${nodes} --nproc_per_node=${devsPerNode} --rdzv_backend=c10d --rdzv_endpoint="$MASTER_ADDR:29500" --rdzv_id=${modelClass} \\`
        : `  ${venv}/torchrun --standalone --nnodes=1 --nproc_per_node=${devsPerNode} \\`,
      '  -m nothingup.cli train "$RUN_DIR/spec.json"',
    ].join('\n');
    const stageScript = [
      '#!/bin/bash',
      '# Run on gadi-dm.nci.org.au (outbound internet enabled on Data-Mover nodes only)',
      'set -euo pipefail',
      'module load singularity',
      `mkdir -p "${workRoot}/containers" "${runDir}"`,
      `singularity pull "${workRoot}/containers/nothingup-cuda.sif" docker://ghcr.io/nothing-up/nothingup-cuda:cu128`,
      '# Stop before a job is queued and charged if this account cannot run the image’s Python',
      `singularity exec "${workRoot}/containers/nothingup-cuda.sif" ${venv}/python --version`,
      '# spec.json and code.tar.zst come from the bundle command below',
      `zstd -dc ./code.tar.zst | tar -xf - -C "${runDir}"`,
      `cp -f ./spec.json ./train.pbs "${runDir}/"`,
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
      script_filename: 'train.pbs',
      job_script: jobScript,
      stage_filename: 'stage_data_mover.sh',
      stage_script: stageScript,
      cli_bundle_cmd: `nothingup hpc bundle ${modelClass} --target gadi --project ${proj} --queue ${q.id} --devices ${totalDevs} --hours ${hours} --include-code --out ./hpc-gadi-${modelClass}`,
      cli_fold_cmd: `nothingup hpc fold ./home-gadi-${modelClass}`,
    };
  }

  const gpuAcct = proj.endsWith('-gpu') ? proj : `${proj}-gpu`;
  const baseProj = proj.endsWith('-gpu') ? proj.slice(0, -4) : proj;
  const workRoot = `/scratch/${baseProj}/$USER/nothingup`;
  const runDir = `${workRoot}/runs/${fakeRid}`;
  const jobScript = [
    '#!/bin/bash -l',
    `# Nothing Up · Pawsey Setonix HPE Cray EX Slurm Training Run (${runName} · AMD MI250X ROCm)`,
    `#SBATCH --account=${gpuAcct}`,
    `#SBATCH --partition=${q.id}`,
    `#SBATCH --job-name=nothingup-${modelClass}`,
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
    'export NOTHINGUP_BACKEND=torch NOTHINGUP_RUN_LOG=1 NOTHINGUP_LEDGER="$RUN_DIR/run.sqlite" HF_HUB_OFFLINE=1',
    'export MASTER_ADDR=$(scontrol show hostnames "$SLURM_JOB_NODELIST" | head -n 1) MASTER_PORT=29500',
    `srun -N ${nodes} -n ${totalDevs} --ntasks-per-node=${devsPerNode} --cpus-per-task=8 --gpus-per-task=1 --gpu-bind=closest \\`,
    `  singularity exec --rocm --bind "/scratch/${baseProj}:/scratch/${baseProj},/tmp:/tmp" \\`,
    `  "${workRoot}/containers/nothingup-rocm.sif" python3 -m nothingup.cli train "$RUN_DIR/spec.json"`,
  ].join('\n');
  const stageScript = [
    '#!/bin/bash',
    '# Run on setonix.pawsey.org.au or data-mover.pawsey.org.au before sbatch',
    'set -euo pipefail',
    'module load singularity/4.1.0-slurm || module load singularity',
    `mkdir -p "${workRoot}/containers" "${runDir}"`,
    `singularity pull "${workRoot}/containers/nothingup-rocm.sif" docker://rocm/pytorch:rocm6.2.4_ubuntu22.04_py3.10_pytorch_release_2.4.0`,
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
    script_filename: 'train.slurm',
    job_script: jobScript,
    stage_filename: 'stage_data_mover.sh',
    stage_script: stageScript,
    cli_bundle_cmd: `nothingup hpc bundle ${modelClass} --target setonix --project ${proj} --queue ${q.id} --devices ${totalDevs} --hours ${hours} --include-code --out ./hpc-setonix-${modelClass}`,
    cli_fold_cmd: `nothingup hpc fold ./home-setonix-${modelClass}`,
  };
}

export interface HpcBatchStudioProps {
  open?: boolean;
  onToggle?: () => void;
}

export default function HpcBatchStudio({ open = true, onToggle }: HpcBatchStudioProps) {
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
    setLivePack(null); // clear stale pack immediately so script_filename (train.pbs vs train.slurm) updates instantly
    if (next === 'gadi') {
      setQueue('dgxa100');
      if (project === 'pawsey1001' || project.startsWith('pawsey')) setProject('iu98');
    } else {
      setQueue('gpu');
      if (project === 'iu98') setProject('pawsey1001');
    }
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      api
        .post<HpcScriptPack & { ok?: boolean }>('/api/factory/hpc/script', {
          target,
          model_class: modelClass,
          project,
          queue,
          devices,
          walltime_hours: hours,
        })
        .then((data) => {
          if (!cancelled && data && data.job_script && data.target === target) setLivePack(data);
        })
        .catch(() => {
          if (!cancelled) setLivePack(null);
        });
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, target, modelClass, project, queue, devices, hours]);

  const activeQueue = QUEUES_BY_TARGET[target].find((q) => q.id === queue) ?? QUEUES_BY_TARGET[target][0];

  const pack = useMemo(() => {
    if (livePack && livePack.target === target) return livePack;
    return buildFallbackPack(target, modelClass, project, queue, devices, hours);
  }, [livePack, target, modelClass, project, queue, devices, hours]);

  const shownScript = activeTab === 'job' ? pack.job_script : pack.stage_script;
  const shownFilename = activeTab === 'job' ? pack.script_filename : pack.stage_filename;

  const copyScript = () => {
    void navigator.clipboard?.writeText(shownScript).then(() => {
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
    <section id="hpc-batch-studio" className={cardCls(false, 'panel')}>
      <div className="uni-bar-head">
        <div>
          <h2 className="uni-sec-title">
            <Server size={16} aria-hidden="true" /> National Supercomputer Batch Studio
          </h2>
          <p className="uni-sec-sub">
            Have an NCMAS, University Partner Share, or Adapter grant? Generate air-gap-safe rootless Singularity
            scripts for <b>NCI Gadi (PBS · CUDA)</b> or <b>Pawsey Setonix (Slurm · AMD MI250X)</b>.
          </p>
        </div>
        {onToggle ? (
          <button
            type="button"
            className={btnCls('outline', 'h-8 px-3')}
            aria-expanded={open}
            onClick={onToggle}
          >
            {open ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
            {open ? 'Hide script generator' : 'Open script generator'}
          </button>
        ) : null}
      </div>

      {open ? (
        <div style={{ marginTop: 14, minWidth: 0 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              aria-pressed={target === 'gadi'}
              className={btnCls(target === 'gadi' ? 'default' : 'outline', 'h-8 px-3')}
              onClick={() => switchTarget('gadi')}
            >
              NCI Gadi (Canberra · PBS)
            </button>
            <button
              type="button"
              aria-pressed={target === 'setonix'}
              className={btnCls(target === 'setonix' ? 'default' : 'outline', 'h-8 px-3')}
              onClick={() => switchTarget('setonix')}
            >
              Pawsey Setonix (Perth · Slurm)
            </button>
          </div>

          <div className="uni-hpc-grid">
            <label className="uni-field">
              <span className="uni-field-label">{target === 'gadi' ? 'NCI Project (-P)' : 'Pawsey Account'}</span>
              <input
                type="text"
                className="uni-input"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                placeholder={target === 'gadi' ? 'iu98' : 'pawsey1001'}
              />
            </label>
            <label className="uni-field">
              <span className="uni-field-label">{target === 'gadi' ? 'PBS Queue' : 'Slurm Partition'}</span>
              <Select
                value={queue}
                onChange={(e) => {
                  const next = QUEUES_BY_TARGET[target].find((q) => q.id === e.target.value);
                  setQueue(e.target.value);
                  if (next) setDevices((d) => Math.min(maxDevices(next), d));
                }}
                className="uni-input"
              >
                {QUEUES_BY_TARGET[target].map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </Select>
            </label>
            <label className="uni-field">
              <span className="uni-field-label">Model Class</span>
              <Select
                value={modelClass}
                onChange={(e) => {
                  const cls = e.target.value as ModelClassKey;
                  setModelClass(cls);
                  setDevices(cls === '100m' ? 2 : cls === '500m' ? 4 : cls === '1b' ? 8 : 16);
                }}
                className="uni-input"
              >
                <option value="100m">Ned Kelly · 100M</option>
                <option value="500m">Hargrave · ~384M</option>
                <option value="1b">Sovereign · 1B</option>
                <option value="3b">Sovereign · 3B</option>
              </Select>
            </label>
            <label className="uni-field">
              <span className="uni-field-label">{target === 'gadi' ? 'NVIDIA GPUs' : 'MI250X GCDs'}</span>
              <input
                type="number"
                min={1}
                max={maxDevices(activeQueue)}
                step={target === 'setonix' ? 2 : 1}
                className="uni-input"
                value={devices}
                onChange={(e) => setDevices(Math.min(maxDevices(activeQueue), Math.max(1, Number(e.target.value) || 1)))}
              />
            </label>
            <label className="uni-field">
              <span className="uni-field-label">Walltime (hours)</span>
              <input
                type="number"
                min={0.5}
                max={maxHours(activeQueue, devices)}
                step={0.5}
                className="uni-input"
                value={hours}
                onChange={(e) => setHours(Math.max(0.5, Number(e.target.value) || 1))}
              />
            </label>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
            <span className={pillCls('good')}>
              {pack.nodes} node{pack.nodes > 1 ? 's' : ''} · {pack.total_devices} × {pack.device_unit}
            </span>
            <span className={pillCls('')}>~{pack.estimated_su.toLocaleString()} SU</span>
            <span className={pillCls('')}>
              {target === 'gadi' ? 'Air-gapped · stage via gadi-dm' : 'ROCm BF16 · /tmp MIOpen · Slingshot-11'}
            </span>
          </div>

          <div className="uni-code-card">
            <div className="uni-code-head">
              <div className="uni-code-tabs">
                <button
                  type="button"
                  aria-pressed={activeTab === 'job'}
                  className={btnCls(activeTab === 'job' ? 'default' : 'outline', 'h-7 px-2.5')}
                  onClick={() => setActiveTab('job')}
                >
                  1 · {pack.script_filename} ({target === 'gadi' ? 'qsub' : 'sbatch'})
                </button>
                <button
                  type="button"
                  aria-pressed={activeTab === 'stage'}
                  className={btnCls(activeTab === 'stage' ? 'default' : 'outline', 'h-7 px-2.5')}
                  onClick={() => setActiveTab('stage')}
                >
                  2 · {pack.stage_filename}
                </button>
              </div>
              <div className="uni-code-actions">
                <button type="button" className="uni-copy-btn" onClick={copyScript}>
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied' : `Copy ${shownFilename}`}
                </button>
                <button type="button" className="uni-copy-btn" onClick={downloadScript}>
                  <Download size={12} />
                  Download
                </button>
              </div>
            </div>

            <pre className="mono uni-pre">{shownScript}</pre>

            <div className="uni-cli-foot">
              <div>
                <Terminal size={12} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
                <b>Bundle offline:</b> <code className="mono">{pack.cli_bundle_cmd}</code>
              </div>
              <div>
                <Terminal size={12} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
                <b>Fold checkpoints home:</b> <code className="mono">{pack.cli_fold_cmd}</code>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

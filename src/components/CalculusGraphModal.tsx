import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Check,
  Calculator,
  Layers,
  Sigma,
  Box,
  AreaChart,
  Sparkles,
} from 'lucide-react';
import katex from 'katex';
import {
  CalculusGraphConfig,
  CalculusGraphMode,
  CrossSectionShapeType,
} from '../types';
import {
  CALCULUS_PRESETS,
  computeCalculusMetrics,
  parseBoundExpression,
} from '../utils/calculusUtils';
import { drawFunctionGraph } from '../utils/mathGraphRenderer';
import { VirtualMathKeyboard } from './VirtualMathKeyboard';

interface CalculusGraphModalProps {
  isOpen: boolean;
  initialConfig?: CalculusGraphConfig;
  isEditing?: boolean;
  onClose: () => void;
  onApply: (config: CalculusGraphConfig) => void;
}

const DEFAULT_CONFIG: CalculusGraphConfig = CALCULUS_PRESETS[0].config;

const CURVE_SWATCHES = [
  '#38bdf8',
  '#facc15',
  '#4ade80',
  '#fb923c',
  '#fb7185',
  '#c084fc',
  '#ffffff',
];

const FILL_SWATCHES: Array<{ label: string; value: string; dot: string }> = [
  { label: 'Xanh dương', value: 'rgba(56, 189, 248, 0.28)', dot: '#38bdf8' },
  { label: 'Vàng hổ phách', value: 'rgba(250, 204, 21, 0.25)', dot: '#facc15' },
  { label: 'Xanh ngọc', value: 'rgba(74, 222, 128, 0.26)', dot: '#4ade80' },
  { label: 'Cam san hô', value: 'rgba(251, 146, 60, 0.28)', dot: '#fb923c' },
  { label: 'Hồng phấn', value: 'rgba(251, 113, 133, 0.28)', dot: '#fb7185' },
];

export const CalculusGraphModal: React.FC<CalculusGraphModalProps> = ({
  isOpen,
  initialConfig,
  isEditing = false,
  onClose,
  onApply,
}) => {
  const [config, setConfig] = useState<CalculusGraphConfig>(initialConfig || DEFAULT_CONFIG);
  const [aInput, setAInput] = useState<string>(
    initialConfig?.aExpr ?? String(initialConfig?.a ?? DEFAULT_CONFIG.a)
  );
  const [bInput, setBInput] = useState<string>(
    initialConfig?.bExpr ?? String(initialConfig?.b ?? DEFAULT_CONFIG.b)
  );
  const [casioTarget, setCasioTarget] = useState<'fn1' | 'fn2' | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (isOpen) {
      const next = initialConfig ? { ...initialConfig } : { ...DEFAULT_CONFIG };
      setConfig(next);
      setAInput(next.aExpr ?? String(next.a));
      setBInput(next.bExpr ?? String(next.b));
      setCasioTarget(null);
    }
  }, [isOpen, initialConfig]);

  const aNum = useMemo(() => parseBoundExpression(aInput, config.a), [aInput, config.a]);
  const bNum = useMemo(() => parseBoundExpression(bInput, config.b), [bInput, config.b]);
  const lo = Math.min(aNum, bNum);
  const hi = Math.max(aNum, bNum);

  const effectiveConfig: CalculusGraphConfig = useMemo(
    () => ({
      ...config,
      a: lo,
      b: hi,
      aExpr: aInput.trim(),
      bExpr: bInput.trim(),
      sliceX:
        config.sliceX !== undefined
          ? Math.max(lo, Math.min(hi, config.sliceX))
          : (lo + hi) / 2,
    }),
    [config, lo, hi, aInput, bInput]
  );

  const metrics = useMemo(() => computeCalculusMetrics(effectiveConfig), [effectiveConfig]);

  const formulaKatexHtml = useMemo(() => {
    if (!metrics.formulaLatex) return '';
    try {
      return katex.renderToString(metrics.formulaLatex, {
        displayMode: false,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return '';
    }
  }, [metrics.formulaLatex]);

  // Live canvas preview
  useEffect(() => {
    if (!isOpen) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 480;
    const h = 330;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle green blackboard backdrop matching SmartBoard classroom aesthetic
    ctx.fillStyle = '#0f3827';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 24) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 0; gy < h; gy += 24) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    drawFunctionGraph(
      ctx,
      effectiveConfig.mode === 'area'
        ? 'shape_curved_trapezoid_area'
        : 'shape_solid_revolution_volume',
      [
        { x: 10, y: 10 },
        { x: w - 10, y: h - 10 },
      ],
      effectiveConfig.curve1Color || '#38bdf8',
      2.5,
      1,
      {
        showGrid: true,
        showProjections: true,
        axisColor: '#e2e8f0',
        calculusConfig: effectiveConfig,
        hatchPattern: effectiveConfig.hatchPattern,
        fillColor: effectiveConfig.fillColor,
      }
    );
    ctx.restore();
  }, [isOpen, effectiveConfig]);

  if (!isOpen) return null;

  const modePresets = CALCULUS_PRESETS.filter((p) => p.mode === config.mode);

  const handleModeChange = (mode: CalculusGraphMode) => {
    const firstPreset = CALCULUS_PRESETS.find((p) => p.mode === mode);
    if (firstPreset) {
      setConfig({ ...firstPreset.config });
      setAInput(firstPreset.config.aExpr ?? String(firstPreset.config.a));
      setBInput(firstPreset.config.bExpr ?? String(firstPreset.config.b));
    } else {
      setConfig((prev) => ({ ...prev, mode }));
    }
  };

  const handleLoadPreset = (presetConfig: CalculusGraphConfig) => {
    setConfig({ ...presetConfig });
    setAInput(presetConfig.aExpr ?? String(presetConfig.a));
    setBInput(presetConfig.bExpr ?? String(presetConfig.b));
  };

  const appendToken = (field: 'fn1' | 'fn2', token: string) => {
    setConfig((prev) => ({
      ...prev,
      [field]: `${prev[field] || ''}${token}`,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-100">
      <div className="w-full max-w-[1080px] max-h-[94vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl text-slate-100 flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Sigma className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Ứng Dụng Tích Phân: Diện Tích Hình Phẳng &amp; Thể Tích Vật Thể
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Nhập hàm số f(x), chọn cận [a; b] hoặc chọn nhanh hình minh họa SGK để vẽ lên bảng xanh
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-rose-300/80 shadow-lg transition-all cursor-pointer shrink-0 flex items-center justify-center gap-1.5 font-bold text-xs active:scale-95"
            title="Đóng"
            aria-label="Đóng"
          >
            <X className="w-5 h-5 stroke-[2.75]" />
            <span>Đóng</span>
          </button>
        </div>

        {/* Two-Zone Sandbox Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-5">
          {/* LEFT ZONE: Live Blackboard Preview & Result */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="rounded-xl overflow-hidden border border-emerald-700/60 bg-[#0f3827] shadow-inner">
              <canvas
                ref={previewCanvasRef}
                className="w-full h-auto block aspect-[480/330]"
              />
            </div>

            {/* Interactive Slice Position Slider for 3D Modes */}
            {(config.mode === 'solid_cross_section' || config.mode === 'solid_revolution') && (
              <div className="px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-300 whitespace-nowrap shrink-0">
                  Vị trí lát cắt x₀ ={' '}
                  <span className="font-mono tabular-nums text-rose-300 font-bold">
                    {Number((effectiveConfig.sliceX ?? (lo + hi) / 2).toFixed(2))}
                  </span>
                </span>
                <input
                  type="range"
                  min={lo}
                  max={hi}
                  step={Math.max(0.02, (hi - lo) / 60)}
                  value={effectiveConfig.sliceX ?? (lo + hi) / 2}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, sliceX: parseFloat(e.target.value) }))
                  }
                  className="flex-1 accent-rose-500 cursor-pointer"
                />
              </div>
            )}

            {/* Computed Mathematical Formula & Value */}
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-400 mb-1">
                  Công thức tích phân tương ứng:
                </div>
                {formulaKatexHtml ? (
                  <div
                    className="text-sm sm:text-base text-amber-200 overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: formulaKatexHtml }}
                  />
                ) : (
                  <div className="text-xs text-rose-400">{metrics.error || 'Chờ nhập công thức'}</div>
                )}
              </div>

              <div className="text-right shrink-0">
                <div className="text-[11px] font-semibold text-slate-400">
                  {config.mode === 'area' ? 'Diện tích tính được' : 'Thể tích tính được'}
                </div>
                <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-emerald-300">
                  {metrics.valid
                    ? `${config.mode === 'area' ? 'S' : 'V'} = ${metrics.displayValue}`
                    : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT ZONE: Controls, Presets, Bounds & Styling */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-3.5">
            <div className="space-y-3.5">
              {/* 1. Segmented Mode Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleModeChange('area')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    config.mode === 'area'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <AreaChart className="w-3.5 h-3.5 shrink-0" />
                  <span>Diện tích (S)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('solid_cross_section')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    config.mode === 'solid_cross_section'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Vật thể S(x)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('solid_revolution')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    config.mode === 'solid_revolution'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Box className="w-3.5 h-3.5 shrink-0" />
                  <span>Tròn xoay (V)</span>
                </button>
              </div>

              {/* 2. Built-in Illustrative SGK Examples */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Hình minh họa có sẵn (chạm để nạp nhanh):</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {modePresets.map((preset) => {
                    const isActivePreset =
                      config.fn1 === preset.config.fn1 &&
                      (config.fn2 || '') === (preset.config.fn2 || '') &&
                      Math.abs(lo - preset.config.a) < 0.05 &&
                      Math.abs(hi - preset.config.b) < 0.05 &&
                      config.crossSectionShape === preset.config.crossSectionShape;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleLoadPreset(preset.config)}
                        className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          isActivePreset
                            ? 'bg-sky-950/70 border-sky-400 text-white'
                            : 'bg-slate-800/70 hover:bg-slate-800 border-slate-700/80 text-slate-200'
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{preset.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono truncate">
                          {preset.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Function Inputs */}
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-200">
                      {config.mode === 'solid_cross_section'
                        ? config.crossSectionShape === 'custom_area'
                          ? 'Hàm diện tích thiết diện S(x):'
                          : 'Hàm kích thước cạnh / đường kính f(x):'
                        : 'Hàm số chính f(x):'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setCasioTarget('fn1')}
                      className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Calculator className="w-3 h-3" />
                      <span>Bàn phím Casio</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={config.fn1}
                    onChange={(e) => setConfig((prev) => ({ ...prev, fn1: e.target.value }))}
                    placeholder="Ví dụ: y = x^2 + 1"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-sky-400 focus:outline-none text-sm font-mono text-white"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {['x^2', 'x^3', '√(', 'sin(', 'cos(', 'e^(', 'π', '/'].map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => appendToken('fn1', tok)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-slate-200 cursor-pointer"
                      >
                        {tok}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cross-section shape selector OR Optional g(x) */}
                {config.mode === 'solid_cross_section' ? (
                  <div>
                    <label className="text-xs font-bold text-slate-200 block mb-1.5">
                      Hình dạng thiết diện vuông góc với Ox:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'square', label: 'Hình vuông' },
                          { id: 'equilateral_triangle', label: 'Tam giác đều' },
                          { id: 'semicircle', label: 'Nửa hình tròn' },
                          { id: 'custom_area', label: 'Trực tiếp S(x)' },
                        ] as Array<{ id: CrossSectionShapeType; label: string }>
                      ).map((sh) => (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, crossSectionShape: sh.id }))
                          }
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            (config.crossSectionShape || 'square') === sh.id
                              ? 'bg-amber-500 text-slate-950 border-amber-300'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {sh.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(config.hasFn2)}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              hasFn2: e.target.checked,
                              fn2: prev.fn2 || (config.mode === 'area' ? 'y = x + 2' : 'y = 0.7'),
                            }))
                          }
                          className="rounded accent-sky-500"
                        />
                        <span>
                          {config.mode === 'area'
                            ? 'Giới hạn bởi hàm thứ hai g(x) (thay cho trục Ox)'
                            : 'Thêm đường cong trong g(x) (khối tròn xoay rỗng)'}
                        </span>
                      </label>
                      {config.hasFn2 && (
                        <button
                          type="button"
                          onClick={() => setCasioTarget('fn2')}
                          className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Calculator className="w-3 h-3" />
                          <span>Casio</span>
                        </button>
                      )}
                    </div>
                    {config.hasFn2 && (
                      <input
                        type="text"
                        value={config.fn2 || ''}
                        onChange={(e) => setConfig((prev) => ({ ...prev, fn2: e.target.value }))}
                        placeholder="Ví dụ: y = x + 2"
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm font-mono text-white"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* 4. Integration Bounds [a, b] */}
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-200">
                    Chọn cận tích phân [a; b]:
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {[
                      { label: '[0; 2]', a: '0', b: '2' },
                      { label: '[-1; 2]', a: '-1', b: '2' },
                      { label: '[0; 4]', a: '0', b: '4' },
                      { label: '[0; π]', a: '0', b: 'pi' },
                      { label: '[-2; 2]', a: '-2', b: '2' },
                    ].map((bp) => (
                      <button
                        key={bp.label}
                        type="button"
                        onClick={() => {
                          setAInput(bp.a);
                          setBInput(bp.b);
                        }}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-sky-300 cursor-pointer"
                      >
                        {bp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      Cận dưới a (số hoặc π, π/2):
                    </label>
                    <input
                      type="text"
                      value={aInput}
                      onChange={(e) => setAInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono tabular-nums text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      Cận trên b (số hoặc π, 2π):
                    </label>
                    <input
                      type="text"
                      value={bInput}
                      onChange={(e) => setBInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono tabular-nums text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Colors & Hatch Style */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-300">Màu đường cong:</span>
                  <div className="flex items-center gap-1">
                    {CURVE_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, curve1Color: c }))}
                        className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                          (config.curve1Color || '#38bdf8') === c
                            ? 'border-white scale-115 ring-2 ring-sky-400'
                            : 'border-white/30 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c }}
                        aria-label={`Chọn màu đường cong ${c}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-300">Màu tô:</span>
                  <div className="flex items-center gap-1">
                    {FILL_SWATCHES.map((f) => (
                      <button
                        key={f.value}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, fillColor: f.value }))}
                        className={`w-5 h-5 rounded-md border transition-transform cursor-pointer ${
                          config.fillColor === f.value
                            ? 'border-white scale-115 ring-2 ring-sky-400'
                            : 'border-white/30 hover:scale-105'
                        }`}
                        style={{ backgroundColor: f.dot }}
                        title={f.label}
                      />
                    ))}
                  </div>
                  {config.mode === 'area' && (
                    <label className="flex items-center gap-1.5 text-xs text-slate-200 ml-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.hatchPattern !== false}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, hatchPattern: e.target.checked }))
                        }
                        className="rounded accent-emerald-500"
                      />
                      <span>Sọc chéo</span>
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-bold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={!metrics.valid}
                onClick={() => onApply(effectiveConfig)}
                className={`flex-1 sm:flex-initial px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  metrics.valid
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{isEditing ? 'Cập Nhật Hình Trên Bảng' : 'Vẽ Lên Bảng Xanh'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Casio MathType Keyboard Sub-Modal for f(x) or g(x) */}
      <VirtualMathKeyboard
        isOpen={casioTarget !== null}
        initialFormula={
          casioTarget === 'fn2'
            ? isEditing || (config.fn2 && !['y = x', 'y = x + 2', 'y = 0.7'].includes(config.fn2.trim()))
              ? config.fn2 || 'y = '
              : 'y = '
            : isEditing || (config.fn1 && !CALCULUS_PRESETS.some((p) => p.config.fn1.trim() === config.fn1.trim()))
              ? config.fn1 || 'y = '
              : 'y = '
        }
        titleOverride={
          casioTarget === 'fn2'
            ? 'Nhập Hàm Số Thứ Hai g(x)'
            : 'Nhập Hàm Số Tích Phân f(x)'
        }
        applyLabelOverride="Áp Dụng Vào Công Thức"
        onClose={() => setCasioTarget(null)}
        onApply={(formula) => {
          if (casioTarget === 'fn1') {
            setConfig((prev) => ({ ...prev, fn1: formula }));
          } else if (casioTarget === 'fn2') {
            setConfig((prev) => ({ ...prev, fn2: formula, hasFn2: true }));
          }
          setCasioTarget(null);
        }}
      />
    </div>
  );
};

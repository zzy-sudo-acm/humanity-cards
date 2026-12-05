import { useRef, useState, type ChangeEvent } from 'react';
import { Download, Film, RotateCcw, Settings, Upload, Volume2 } from 'lucide-react';
import { MuseumDialog } from './MuseumDialog';

interface MuseumSettingsProps {
  muted: boolean;
  reducedMotion: boolean;
  onToggleSound: () => void;
  onToggleMotion: () => void;
  onExportSave: () => Promise<string>;
  onImportSave: (raw: string) => Promise<boolean>;
  onResetSave: () => Promise<void>;
  onOpenDebug?: () => void;
}

type PendingChange = { kind: 'import'; file: File } | { kind: 'reset' };

const rowClass = 'museum-button museum-settings-row w-full text-left';

export function MuseumSettings({
  muted,
  reducedMotion,
  onToggleSound,
  onToggleMotion,
  onExportSave,
  onImportSave,
  onResetSave,
  onOpenDebug,
}: MuseumSettingsProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function downloadSave() {
    try {
      const json = await onExportSave();
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `humanity-museum-save-${new Date().toLocaleDateString('sv-SE')}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setNotice('已导出存档。');
    } catch {
      setNotice('暂时无法导出存档，请重试。');
    }
  }

  function chooseSave(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    panelRef.current?.hidePopover();
    setPending({ kind: 'import', file });
  }

  async function applyChange() {
    if (!pending || busy) return;
    setBusy(true);
    try {
      if (pending.kind === 'import') {
        const ok = await onImportSave(await pending.file.text());
        setNotice(ok ? '已导入存档。' : '存档格式无效，请选用游戏导出的 JSON 文件。');
      } else {
        await onResetSave();
        setNotice('已重置存档。');
      }
    } catch {
      setNotice('暂时无法写入存档，请重试。');
    } finally {
      setBusy(false);
      setPending(null);
      panelRef.current?.showPopover();
    }
  }

  return (
    <>
      <button type="button" className="museum-icon-button" aria-label="设置" popoverTarget="museum-settings">
        <Settings size={19} aria-hidden="true" />
      </button>
      <input ref={inputRef} className="hidden" type="file" accept=".json,application/json" aria-label="选择存档文件" onChange={chooseSave} />
      <div
        id="museum-settings"
        ref={panelRef}
        popover="auto"
        aria-label="设置"
        className="museum-settings-panel rounded-xl border border-[#ded4c0] bg-[#fbf8f0] p-2 shadow-[0_10px_34px_#34271726]"
      >
        <button type="button" role="switch" aria-label="声音" aria-checked={!muted} className={rowClass} onClick={onToggleSound}>
          <Volume2 size={16} aria-hidden="true" /> 声音 <span className="ml-auto text-[#62533e]">{muted ? '关' : '开'}</span>
        </button>
        <button type="button" role="switch" aria-label="减少动态效果" aria-checked={reducedMotion} data-testid="btn-toggle-reduced-motion" className={rowClass} onClick={onToggleMotion}>
          <Film size={16} aria-hidden="true" /> 减少动态效果 <span className="ml-auto text-[#62533e]">{reducedMotion ? '开' : '关'}</span>
        </button>
        <div className="my-1 border-t border-[#ded4c0]" />
        <button type="button" className={rowClass} onClick={() => void downloadSave()}><Download size={16} aria-hidden="true" /> 导出存档</button>
        <button type="button" className={rowClass} onClick={() => inputRef.current?.click()}><Upload size={16} aria-hidden="true" /> 导入存档</button>
        <button type="button" className={`${rowClass} text-[#973b30]`} onClick={() => {
          panelRef.current?.hidePopover();
          setPending({ kind: 'reset' });
        }}><RotateCcw size={16} aria-hidden="true" /> 重置存档</button>
        {onOpenDebug && (
          <button type="button" data-testid="btn-open-ur-debug-studio" className={rowClass} onClick={() => {
            panelRef.current?.hidePopover();
            onOpenDebug();
          }}>卡牌调试</button>
        )}
        <p role="status" className="px-3 text-xs leading-relaxed text-[#65543b] empty:hidden">{notice}</p>
      </div>

      {pending && (
        <MuseumDialog
          label={pending.kind === 'reset' ? '确认重置存档' : '确认导入存档'}
          className="w-[23rem]"
          onClose={() => !busy && setPending(null)}
        >
          <div className="px-5 pb-5 pt-10 sm:px-6">
            <h2 className="text-lg font-bold">{pending.kind === 'reset' ? '确认重置存档？' : '确认导入存档？'}</h2>
            <p className="my-3 text-sm leading-relaxed text-[#65543b]">
              {pending.kind === 'reset'
                ? '重置会清除当前收藏和进度，并恢复初始馆藏。'
                : `「${pending.file.name}」将替换当前浏览器中的收藏和进度。`}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="museum-button" disabled={busy} onClick={() => setPending(null)}>取消</button>
              <button type="button" className="museum-button" disabled={busy} onClick={() => void downloadSave()}>导出当前存档</button>
              <button type="button" className="museum-button museum-button-primary" disabled={busy} onClick={() => void applyChange()}>
                {busy ? '正在保存' : pending.kind === 'reset' ? '确认重置' : '确认导入'}
              </button>
            </div>
            <p role="status" className="mt-2 text-xs text-[#65543b] empty:hidden">{notice}</p>
          </div>
        </MuseumDialog>
      )}
    </>
  );
}

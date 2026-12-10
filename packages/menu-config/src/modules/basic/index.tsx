import { useState } from 'react';
import { loadBasicConfig, saveBasicConfig } from './api';
import type { BasicConfig } from './api';

export default function BasicConfigPage() {
  const [form, setForm] = useState<BasicConfig>(() => loadBasicConfig());
  const [saved, setSaved] = useState(false);

  const update = <K extends keyof BasicConfig>(key: K, value: BasicConfig[K]) => {
    setSaved(false);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16 }}>
      <h2 style={{ margin: 0, fontSize: 16 }}>基础配置</h2>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 320 }}>
        站点名称
        <input value={form.siteName} onChange={(event) => update('siteName', event.target.value)} />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 320 }}>
        刷新间隔（秒）
        <input
          type="number"
          value={form.refreshSeconds}
          onChange={(event) => update('refreshSeconds', Number(event.target.value))}
        />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 320 }}>
        告警邮箱
        <input value={form.alertEmail} onChange={(event) => update('alertEmail', event.target.value)} />
      </label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          onClick={() => {
            saveBasicConfig(form);
            setSaved(true);
          }}
        >
          保存
        </button>
        {saved ? <span>已保存</span> : null}
      </div>
    </section>
  );
}

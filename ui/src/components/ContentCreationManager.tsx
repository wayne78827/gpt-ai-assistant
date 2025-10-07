import React, { useMemo, useState } from 'react';

export type Platform = 'Instagram' | 'YouTube';

export interface ScheduleSettings {
  enabled: boolean;
  date: string; // ISO date (YYYY-MM-DD)
  time: string; // 24h time (HH:mm)
  timezone: string; // e.g., 'UTC', 'America/Los_Angeles'
}

export interface PublishingStatusItem {
  id: string;
  platform: Platform;
  title: string;
  status: 'queued' | 'generating' | 'generated' | 'scheduled' | 'publishing' | 'published' | 'failed';
  progressPct?: number;
  scheduledFor?: string; // ISO datetime
  publishedAt?: string; // ISO datetime
  error?: string;
}

export interface ContentCreationManagerProps {
  initialScript?: string;
  initialPlatform?: Platform;
  initialSchedule?: Partial<ScheduleSettings>;
  onGenerateVideo?: (args: { script: string; platform: Platform }) => Promise<{ jobId: string } | void> | void;
  onSchedulePublish?: (args: { id: string; schedule: ScheduleSettings }) => Promise<void> | void;
  onPublishNow?: (args: { id: string }) => Promise<void> | void;
  loadStatuses?: () => Promise<PublishingStatusItem[]> | PublishingStatusItem[];
  timezones?: string[];
}

function formatDateTimeLocal(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const mi = pad(date.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export const ContentCreationManager: React.FC<ContentCreationManagerProps> = ({
  initialScript = '',
  initialPlatform = 'Instagram',
  initialSchedule,
  onGenerateVideo,
  onSchedulePublish,
  onPublishNow,
  loadStatuses,
  timezones,
}) => {
  const [script, setScript] = useState<string>(initialScript);
  const [platform, setPlatform] = useState<Platform>(initialPlatform);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [statuses, setStatuses] = useState<PublishingStatusItem[]>([]);

  const now = useMemo(() => new Date(), []);
  const defaultLocal = useMemo(() => formatDateTimeLocal(now), [now]);
  const [scheduleEnabled, setScheduleEnabled] = useState<boolean>(initialSchedule?.enabled ?? false);
  const [scheduleDateTime, setScheduleDateTime] = useState<string>(
    initialSchedule?.date && initialSchedule?.time
      ? `${initialSchedule.date}T${initialSchedule.time}`
      : defaultLocal
  );
  const allTimezones = timezones ?? [
    'UTC',
    'America/Los_Angeles',
    'America/New_York',
    'Europe/London',
    'Europe/Paris',
    'Asia/Tokyo',
    'Asia/Singapore',
  ];
  const [timezone, setTimezone] = useState<string>(initialSchedule?.timezone ?? allTimezones[0]);

  const [localLog, setLocalLog] = useState<string[]>([]);
  const log = (message: string) => setLocalLog((prev) => [`${new Date().toLocaleTimeString()} ${message}`, ...prev]);

  const handleGenerate = async () => {
    if (!script.trim()) {
      log('Script is empty.');
      return;
    }
    setIsGenerating(true);
    setProgressPct(5);
    try {
      log(`Starting video generation for ${platform}...`);
      const res = await onGenerateVideo?.({ script, platform });
      // Simulated progress if caller does not push updates
      for (let p = 10; p <= 95; p += 5) {
        await new Promise((r) => setTimeout(r, 120));
        setProgressPct(p);
      }
      setProgressPct(100);
      setIsGenerating(false);
      log('Video generation completed.');
      if (res && 'jobId' in res && res.jobId) {
        setStatuses((prev) => [
          {
            id: res.jobId,
            platform,
            title: script.slice(0, 40) || 'Untitled',
            status: scheduleEnabled ? 'scheduled' : 'generated',
            progressPct: 100,
            scheduledFor: scheduleEnabled ? new Date(scheduleDateTime).toISOString() : undefined,
          },
          ...prev,
        ]);
      }
    } catch (err) {
      console.error(err);
      setIsGenerating(false);
      setProgressPct(0);
      log('Video generation failed.');
    }
  };

  const schedule: ScheduleSettings = useMemo(() => {
    const dt = new Date(scheduleDateTime);
    return {
      enabled: scheduleEnabled,
      date: scheduleDateTime.slice(0, 10),
      time: scheduleDateTime.slice(11, 16),
      timezone,
    };
  }, [scheduleEnabled, scheduleDateTime, timezone]);

  const refreshStatuses = async () => {
    try {
      const data = await loadStatuses?.();
      if (data && Array.isArray(data)) setStatuses(data);
    } catch (err) {
      console.error(err);
      log('Failed to refresh statuses.');
    }
  };

  const handleSchedule = async (id: string) => {
    try {
      await onSchedulePublish?.({ id, schedule });
      setStatuses((prev) => prev.map((s) => (s.id === id ? { ...s, status: 'scheduled', scheduledFor: new Date(`${schedule.date}T${schedule.time}`).toISOString() } : s)));
      log(`Scheduled ${id} for ${schedule.date} ${schedule.time} (${schedule.timezone}).`);
    } catch (err) {
      console.error(err);
      log('Failed to schedule post.');
    }
  };

  const handlePublishNow = async (id: string) => {
    try {
      await onPublishNow?.({ id });
      setStatuses((prev) => prev.map((s) => (s.id === id ? { ...s, status: 'publishing' } : s)));
      // Simulate publish
      setTimeout(() => {
        setStatuses((prev) => prev.map((s) => (s.id === id ? { ...s, status: 'published', publishedAt: new Date().toISOString() } : s)));
        log(`Published ${id}.`);
      }, 1200);
    } catch (err) {
      console.error(err);
      log('Failed to publish now.');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: '1fr' }}>
      {/* Content Script Input */}
      <section style={{ display: 'grid', gap: 8 }}>
        <label htmlFor="script"><strong>Content Script</strong></label>
        <textarea
          id="script"
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="Write or paste your content script..."
          rows={6}
          style={{ resize: 'vertical', width: '100%' }}
        />
      </section>

      {/* Platform Selection */}
      <section style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div>
          <label htmlFor="platform"><strong>Platform</strong></label>
          <div>
            <select id="platform" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
              <option value="Instagram">Instagram</option>
              <option value="YouTube">YouTube</option>
            </select>
          </div>
        </div>

        <button onClick={handleGenerate} disabled={isGenerating || !script.trim()}>
          {isGenerating ? 'Generating...' : 'Generate Video'}
        </button>

        {isGenerating && (
          <div aria-live="polite" style={{ minWidth: 200 }}>
            <div style={{ height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ width: `${progressPct}%`, height: '100%', background: '#4f46e5', transition: 'width 120ms linear' }} />
            </div>
            <div style={{ fontSize: 12, color: '#555', marginTop: 4 }}>{progressPct}%</div>
          </div>
        )}
      </section>

      {/* Scheduling Controls */}
      <section style={{ display: 'grid', gap: 8 }}>
        <strong>Schedule</strong>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" checked={scheduleEnabled} onChange={(e) => setScheduleEnabled(e.target.checked)} />
          Enable scheduling
        </label>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <label htmlFor="schedule-datetime">Date & Time</label>
            <input
              id="schedule-datetime"
              type="datetime-local"
              value={scheduleDateTime}
              onChange={(e) => setScheduleDateTime(e.target.value)}
              disabled={!scheduleEnabled}
            />
          </div>
          <div>
            <label htmlFor="timezone">Timezone</label>
            <select id="timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} disabled={!scheduleEnabled}>
              {allTimezones.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Publishing Status Dashboard */}
      <section style={{ display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>Publishing Dashboard</strong>
          <button onClick={refreshStatuses}>Refresh</button>
        </div>
        <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Title</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Platform</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Status</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Progress</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Scheduled</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Published</th>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {statuses.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 12, textAlign: 'center', color: '#6b7280' }}>No items yet.</td>
                </tr>
              ) : (
                statuses.map((item) => (
                  <tr key={item.id} style={{ borderTop: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '8px 12px' }}>{item.title}</td>
                    <td style={{ padding: '8px 12px' }}>{item.platform}</td>
                    <td style={{ padding: '8px 12px' }}>{item.status}</td>
                    <td style={{ padding: '8px 12px', minWidth: 120 }}>
                      {typeof item.progressPct === 'number' ? (
                        <div style={{ height: 6, background: '#eee', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${item.progressPct}%`, height: '100%', background: '#10b981' }} />
                        </div>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>{item.scheduledFor ? new Date(item.scheduledFor).toLocaleString() : '—'}</td>
                    <td style={{ padding: '8px 12px' }}>{item.publishedAt ? new Date(item.publishedAt).toLocaleString() : '—'}</td>
                    <td style={{ padding: '8px 12px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button onClick={() => handleSchedule(item.id)} disabled={!scheduleEnabled}>Schedule</button>
                      <button onClick={() => handlePublishNow(item.id)}>Publish Now</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Local activity log */}
      <section style={{ display: 'grid', gap: 8 }}>
        <strong>Activity</strong>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 4 }}>
          {localLog.map((line, idx) => (
            <li key={idx} style={{ fontSize: 12, color: '#4b5563' }}>{line}</li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default ContentCreationManager;

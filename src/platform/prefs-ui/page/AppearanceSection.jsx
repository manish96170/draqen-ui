import { useLocale, useT } from '@/platform/i18n/react.js';
import { INHERIT, PrefField } from './PrefField.jsx';

const NUMBER_FORMATS = ['en-US', 'en-GB', 'en-IN', 'de-DE', 'fr-FR'];
const DATE_FORMATS = ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY'];
const SAMPLE = 1234567.5;

/** 2024-01-07 is a Sunday, so day 0 is Sunday. Names come from Intl in the UI language. @param {string} locale */
const weekdays = (locale) =>
  [0, 1, 2, 3, 4, 5, 6].map((d) => ({
    id: String(d),
    label: new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(
      Date.UTC(2024, 0, 7 + d),
    ),
  }));
const zones = () =>
  typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];

const HOURS = { '12h': 'hour12', '24h': 'hour24' };
/** @param {string} id @param {(k: string) => string} t */
const opt = (id, t) => ({
  id,
  // i18n-key: prefs.option.system.label, prefs.option.light.label, prefs.option.dark.label, prefs.option.compact.label, prefs.option.comfortable.label, prefs.option.small.label, prefs.option.medium.label, prefs.option.large.label, prefs.option.locale.label, prefs.option.hour12.label, prefs.option.hour24.label
  label: t(`prefs.option.${HOURS[/** @type {'12h'} */ (id)] ?? id}.label`),
});

/** @param {{ title: string, children: import('react').ReactNode }} props */
function Group({ title, children }) {
  return (
    <section className="dq-prefs__group" aria-label={title}>
      <h2 className="dq-prefs__group-title">{title}</h2>
      {children}
    </section>
  );
}

function LookGroup() {
  const t = useT();
  return (
    <Group title={t('prefs.appearance.group.look.title')}>
      <PrefField
        prefKey="theme"
        kind="radio"
        label={t('prefs.theme.label')}
        hint={t('prefs.theme.hint')}
        options={['system', 'light', 'dark'].map((k) => opt(k, t))}
      />
      <PrefField
        prefKey="high_contrast"
        kind="switch"
        label={t('prefs.high_contrast.label')}
        hint={t('prefs.high_contrast.hint')}
      />
      <PrefField
        prefKey="density"
        kind="radio"
        label={t('prefs.density.label')}
        options={['compact', 'comfortable'].map((k) => opt(k, t))}
      />
      <PrefField
        prefKey="font_size"
        kind="radio"
        label={t('prefs.font_size.label')}
        options={['small', 'medium', 'large'].map((k) => opt(k, t))}
      />
    </Group>
  );
}

function FormatFields() {
  const t = useT();
  const inherit = { id: INHERIT, label: t('prefs.option.inherit.label') };
  const follow = opt('locale', t);
  const numbers = NUMBER_FORMATS.map((id) => ({
    id,
    label: new Intl.NumberFormat(id).format(SAMPLE),
  }));
  return (
    <>
      <PrefField
        prefKey="date_format"
        kind="select"
        nullable
        label={t('prefs.date_format.label')}
        options={[inherit, follow, ...DATE_FORMATS.map((id) => ({ id, label: id }))]}
      />
      <PrefField
        prefKey="time_format"
        kind="select"
        nullable
        label={t('prefs.time_format.label')}
        options={[inherit, follow, opt('12h', t), opt('24h', t)]}
      />
      <PrefField
        prefKey="number_format"
        kind="select"
        nullable
        label={t('prefs.number_format.label')}
        options={[inherit, follow, ...numbers]}
      />
    </>
  );
}

function RegionGroup() {
  const t = useT();
  const { locale, supported } = useLocale();
  const inherit = { id: INHERIT, label: t('prefs.option.inherit.label') };
  const languages = supported.map((l) => ({ id: l.code, label: l.nativeName }));
  const zoneOptions = zones().map((id) => ({ id, label: id.replaceAll('_', ' ') }));
  return (
    <Group title={t('prefs.appearance.group.region.title')}>
      <PrefField
        prefKey="ui_language"
        kind="select"
        label={t('prefs.language.label')}
        options={languages}
      />
      <PrefField
        prefKey="timezone"
        kind="select"
        nullable
        label={t('prefs.timezone.label')}
        options={[inherit, ...zoneOptions]}
      />
      <FormatFields />
      <PrefField
        prefKey="first_weekday"
        kind="select"
        nullable
        parse={Number}
        label={t('prefs.first_weekday.label')}
        options={[inherit, ...weekdays(locale)]}
      />
    </Group>
  );
}

/** Theme, density, text size, language, time zone and formats (`ui/preferences.md`, Appearance and regional). */
export default function AppearanceSection() {
  return (
    <div className="dq-prefs__section">
      <LookGroup />
      <RegionGroup />
    </div>
  );
}

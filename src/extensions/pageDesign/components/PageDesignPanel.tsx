import * as React from 'react';
import {
  DefaultButton,
  MessageBar,
  MessageBarType,
  Panel,
  PanelType,
  Pivot,
  PivotItem,
  PrimaryButton,
  Spinner,
  SpinnerSize,
  Stack
} from '@fluentui/react';
import * as strings from 'PageDesignApplicationCustomizerStrings';
import { PageDesignService } from '../services/PageDesignService';
import { DomInjector } from '../services/DomInjector';
import { CodeEditor } from './CodeEditor';

type TabKey = 'css' | 'js';

interface IStatus {
  type: MessageBarType;
  text: string;
}

export interface IPageDesignPanelProps {
  service: PageDesignService;
  onDismiss: () => void;
}

const EDITOR_HEIGHT = 'calc(100vh - 290px)';

export const PageDesignPanel: React.FC<IPageDesignPanelProps> = ({ service, onDismiss }) => {
  const [css, setCss] = React.useState('');
  const [js, setJs] = React.useState('');
  const [saved, setSaved] = React.useState({ css: '', js: '' });
  const [tab, setTab] = React.useState<TabKey>('css');
  const [loading, setLoading] = React.useState(true);
  const [loadFailed, setLoadFailed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [status, setStatus] = React.useState<IStatus | undefined>(undefined);

  React.useEffect(() => {
    let cancelled = false;
    service.loadDesign()
      .then((design) => {
        if (cancelled) { return; }
        setCss(design.css);
        setJs(design.js);
        setSaved(design);
        setLoading(false);
      })
      .catch((e: Error) => {
        if (cancelled) { return; }
        setLoadFailed(true);
        setLoading(false);
        setStatus({ type: MessageBarType.error, text: `${strings.LoadError} ${e.message}` });
      });
    return () => { cancelled = true; };
  }, [service]);

  const dirty = css !== saved.css || js !== saved.js;

  const dismiss = (): void => {
    if (dirty && !window.confirm(strings.ConfirmDiscard)) { return; }
    onDismiss();
  };

  const save = async (): Promise<void> => {
    setBusy(true);
    setStatus(undefined);
    try {
      await service.saveDesign(css, js);
      setSaved({ css, js });
      setStatus({ type: MessageBarType.success, text: strings.SavedMessage });
    } catch (e) {
      setStatus({ type: MessageBarType.error, text: `${strings.SaveError} ${(e as Error).message}` });
    } finally {
      setBusy(false);
    }
  };

  // Injects the content of the currently opened tab into the page.
  const preview = (): void => {
    if (tab === 'css') {
      DomInjector.applyCss(css);
      setStatus({ type: MessageBarType.success, text: strings.CssPreviewApplied });
    } else {
      const error = DomInjector.applyScript(js);
      setStatus(error
        ? { type: MessageBarType.error, text: strings.JsPreviewError.replace('{0}', error) }
        : { type: MessageBarType.success, text: strings.JsPreviewApplied });
    }
  };

  const renderFooter = (): JSX.Element => (
    <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
      <PrimaryButton text={strings.Save} onClick={save} disabled={busy || loading || loadFailed} />
      <DefaultButton text={strings.Preview} onClick={preview} disabled={busy || loading} />
      {busy && <Spinner size={SpinnerSize.small} />}
    </Stack>
  );

  return (
    <Panel
      isOpen
      type={PanelType.custom}
      customWidth="720px"
      headerText={strings.PanelTitle}
      closeButtonAriaLabel={strings.Close}
      onDismiss={dismiss}
      isBlocking={false}
      isLightDismiss={false}
      isFooterAtBottom
      onRenderFooterContent={renderFooter}
    >
      <Pivot
        headersOnly
        selectedKey={tab}
        onLinkClick={(item?: PivotItem) => {
          if (item && item.props.itemKey) { setTab(item.props.itemKey as TabKey); }
        }}
      >
        <PivotItem headerText={strings.TabCss} itemKey="css" />
        <PivotItem headerText={strings.TabJs} itemKey="js" />
      </Pivot>

      <div style={{ paddingTop: 12 }}>
        {status && (
          <MessageBar
            messageBarType={status.type}
            onDismiss={() => setStatus(undefined)}
            styles={{ root: { marginBottom: 8 } }}
          >
            {status.text}
          </MessageBar>
        )}

        {loading ? (
          <Spinner size={SpinnerSize.large} label={strings.Loading} />
        ) : (
          <>
            <div style={{ display: tab === 'css' ? 'block' : 'none' }}>
              <CodeEditor highlight="css" value={css} onChange={setCss} ariaLabel={strings.CssEditorLabel} height={EDITOR_HEIGHT} />
            </div>
            <div style={{ display: tab === 'js' ? 'block' : 'none' }}>
              <CodeEditor highlight="javascript" value={js} onChange={setJs} ariaLabel={strings.JsEditorLabel} height={EDITOR_HEIGHT} />
            </div>
          </>
        )}
      </div>
    </Panel>
  );
};

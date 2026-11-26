const CSS_ELEMENT_ID = 'pagedesign-css';
const JS_ELEMENT_ID = 'pagedesign-js';

/**
 * Injects CSS / JavaScript text into the current page.
 * Calling a method again replaces the previously injected element.
 */
export class DomInjector {
  public static applyCss(css: string): void {
    let el = document.getElementById(CSS_ELEMENT_ID) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement('style');
      el.id = CSS_ELEMENT_ID;
      el.type = 'text/css';
      document.head.appendChild(el);
    }
    el.textContent = css;
  }

  /**
   * Executes the given script. Returns an error message if the script
   * raised a (syntax or runtime) error while being executed.
   */
  public static applyScript(js: string): string | undefined {
    const old = document.getElementById(JS_ELEMENT_ID);
    if (old && old.parentNode) {
      old.parentNode.removeChild(old);
    }
    if (!js.trim()) {
      return undefined;
    }

    let error: string | undefined;
    const handler = (e: ErrorEvent): void => {
      error = e.message;
    };

    const script = document.createElement('script');
    script.id = JS_ELEMENT_ID;
    script.type = 'text/javascript';
    script.text = js;

    window.addEventListener('error', handler);
    try {
      document.body.appendChild(script); // inline scripts run synchronously
    } finally {
      window.removeEventListener('error', handler);
    }
    return error;
  }
}

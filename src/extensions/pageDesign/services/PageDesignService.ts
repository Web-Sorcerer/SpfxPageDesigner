import { ApplicationCustomizerContext } from '@microsoft/sp-application-base';
import { ISPHttpClientOptions, SPHttpClient, SPHttpClientResponse } from '@microsoft/sp-http';

export const DESIGN_FOLDER_NAME = 'SiteDesign';
export const CSS_FILE_NAME = 'pagedesign.css';
export const JS_FILE_NAME = 'pagefeature.js';

export interface IPageDesign {
  css: string;
  js: string;
}

/** Escapes a value for use inside decodedurl='...' of a REST url. */
const enc = (value: string): string =>
  encodeURIComponent(value.replace(/'/g, "''")).replace(/%2F/gi, '/');

/**
 * Reads and writes pagedesign.css / pagefeature.js in the folder "SiteDesign"
 * of the default document library of the current web.
 */
export class PageDesignService {
  private _folderUrl: string | undefined;

  constructor(private _context: ApplicationCustomizerContext) {}

  public async loadDesign(): Promise<IPageDesign> {
    const [css, js] = await Promise.all([
      this._readFile(CSS_FILE_NAME),
      this._readFile(JS_FILE_NAME)
    ]);
    return { css, js };
  }

  public async saveDesign(css: string, js: string): Promise<void> {
    const folder = await this._ensureFolder();
    await this._upload(folder, CSS_FILE_NAME, css);
    await this._upload(folder, JS_FILE_NAME, js);
  }

  // ---------------------------------------------------------------- folder

  private get _api(): string {
    return `${this._context.pageContext.web.absoluteUrl}/_api/web`;
  }

  /** Server-relative url of <default library>/SiteDesign (does not create it). */
  private async _getFolderUrl(): Promise<string> {
    if (!this._folderUrl) {
      const res = await this._send('GET', `${this._api}/DefaultDocumentLibrary/RootFolder?$select=ServerRelativeUrl`);
      await this._ensureOk(res);
      const json = (await res.json()) as { ServerRelativeUrl: string };
      this._folderUrl = `${json.ServerRelativeUrl.replace(/\/$/, '')}/${DESIGN_FOLDER_NAME}`;
    }
    return this._folderUrl;
  }

  private async _ensureFolder(): Promise<string> {
    const folder = await this._getFolderUrl();
    if (!(await this._folderExists(folder))) {
      const res = await this._send('POST', `${this._api}/folders/add('${enc(folder)}')`);
      await this._ensureOk(res);
    }
    return folder;
  }

  private async _folderExists(folder: string): Promise<boolean> {
    const res = await this._send('GET', `${this._api}/GetFolderByServerRelativePath(decodedurl='${enc(folder)}')?$select=Exists`);
    if (res.status === 404) {
      return false;
    }
    await this._ensureOk(res);
    const json = (await res.json()) as { Exists?: boolean };
    return json.Exists === true;
  }

  // ----------------------------------------------------------------- files

  private async _readFile(name: string): Promise<string> {
    const folder = await this._getFolderUrl();
    const path = `${folder}/${name}`;
    const res = await this._send('GET', `${this._api}/GetFileByServerRelativePath(decodedurl='${enc(path)}')/$value`, { accept: '*/*' });
    if (res.status === 404) {
      return '';
    }
    await this._ensureOk(res);
    return (await res.text()).replace(/^\uFEFF/, '');
  }

  private async _upload(folder: string, name: string, content: string): Promise<void> {
    const url = `${this._api}/GetFolderByServerRelativePath(decodedurl='${enc(folder)}')`
      + `/Files/AddUsingPath(decodedurl='${enc(name)}',overwrite=true)`;
    const res = await this._send('POST', url, { body: content });
    await this._ensureOk(res);
  }

  // ------------------------------------------------------------------ http

  private _send(
    method: 'GET' | 'POST',
    url: string,
    opts: { body?: string; accept?: string } = {}
  ): Promise<SPHttpClientResponse> {
    const headers: { [key: string]: string } = {
      Accept: opts.accept || 'application/json;odata=nometadata',
      'odata-version': ''
    };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/octet-stream';
    }
    const options: ISPHttpClientOptions = { headers, body: opts.body };
    const client = this._context.spHttpClient;
    return method === 'GET'
      ? client.get(url, SPHttpClient.configurations.v1, options)
      : client.post(url, SPHttpClient.configurations.v1, options);
  }

  private async _ensureOk(res: SPHttpClientResponse): Promise<void> {
    if (res.ok) {
      return;
    }
    let message = `${res.status} ${res.statusText}`;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const json: any = await res.json();
      const err = json['odata.error'] || json.error;
      const detail = err && err.message && (err.message.value || err.message);
      if (typeof detail === 'string') {
        message = detail;
      }
    } catch {
      // keep status text
    }
    throw new Error(message);
  }
}

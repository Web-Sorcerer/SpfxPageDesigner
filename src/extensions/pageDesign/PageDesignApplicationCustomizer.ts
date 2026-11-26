import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { Log } from '@microsoft/sp-core-library';
import {
  BaseApplicationCustomizer,
  PlaceholderContent,
  PlaceholderName
} from '@microsoft/sp-application-base';
import { SPPermission } from '@microsoft/sp-page-context';

import { PageDesignBar } from './components/PageDesignBar';
import { DomInjector } from './services/DomInjector';
import { PageDesignService } from './services/PageDesignService';

const LOG_SOURCE = 'PageDesignApplicationCustomizer';

export interface IPageDesignApplicationCustomizerProperties {
  /** Apply the saved pagedesign.css / pagefeature.js on every page load (default: true). */
  applyOnLoad?: boolean;
}

export default class PageDesignApplicationCustomizer
  extends BaseApplicationCustomizer<IPageDesignApplicationCustomizerProperties> {

  private _top: PlaceholderContent | undefined;
  private _service!: PageDesignService;
  private _applied = false;

  public onInit(): Promise<void> {
    this._service = new PageDesignService(this.context);
    this.context.application.navigatedEvent.add(this, this._update);
    this.context.placeholderProvider.changedEvent.add(this, this._update);
    this._update();
    return Promise.resolve();
  }

  public onDispose(): void {
    this.context.application.navigatedEvent.remove(this, this._update);
    this.context.placeholderProvider.changedEvent.remove(this, this._update);
    this._removeBar();
  }

  private _update = (): void => {
    if (!this._isSitePage()) {
      this._removeBar();
      return;
    }

    const applyOnLoad = !this.properties || this.properties.applyOnLoad !== false;
    if (applyOnLoad && !this._applied) {
      this._applied = true;
      this._applySavedDesign();
    }

    if (this._canEdit()) {
      this._renderBar();
    } else {
      this._removeBar();
    }
  };

  /** True for modern pages (items of the SitePages library). */
  private _isSitePage(): boolean {
    const pc = this.context.pageContext;
    const listUrl = ((pc.list && pc.list.serverRelativeUrl) || '').toLowerCase();
    return !!pc.listItem && /\/sitepages$/.test(listUrl);
  }

  private _canEdit(): boolean {
    return this.context.pageContext.web.permissions.hasPermission(SPPermission.editListItems);
  }

  private _applySavedDesign(): void {
    this._service.loadDesign()
      .then((design) => {
        if (design.css) { DomInjector.applyCss(design.css); }
        if (design.js) { DomInjector.applyScript(design.js); }
      })
      .catch((e: Error) => Log.warn(LOG_SOURCE, `Saved page design could not be applied: ${e.message}`, this.context.serviceScope));
  }

  private _renderBar(): void {
    if (!this._top) {
      this._top = this.context.placeholderProvider.tryCreateContent(PlaceholderName.Top, {
        onDispose: this._onPlaceholderDispose
      });
    }
    if (this._top && this._top.domElement) {
      ReactDOM.render(React.createElement(PageDesignBar, { service: this._service }), this._top.domElement);
    }
  }

  private _removeBar(): void {
    const top = this._top;
    if (top) {
      if (top.domElement) { ReactDOM.unmountComponentAtNode(top.domElement); }
      this._top = undefined;
      top.dispose();
    }
  }

  private _onPlaceholderDispose = (): void => {
    if (this._top && this._top.domElement) {
      ReactDOM.unmountComponentAtNode(this._top.domElement);
    }
    this._top = undefined;
  };
}

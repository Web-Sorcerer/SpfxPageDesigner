declare interface IPageDesignApplicationCustomizerStrings {
  ButtonText: string;
  PanelTitle: string;
  Close: string;
  TabCss: string;
  TabJs: string;
  CssEditorLabel: string;
  JsEditorLabel: string;
  Save: string;
  Preview: string;
  Loading: string;
  SavedMessage: string;
  CssPreviewApplied: string;
  JsPreviewApplied: string;
  JsPreviewError: string;
  LoadError: string;
  SaveError: string;
  ConfirmDiscard: string;
}

declare module 'PageDesignApplicationCustomizerStrings' {
  const strings: IPageDesignApplicationCustomizerStrings;
  export = strings;
}

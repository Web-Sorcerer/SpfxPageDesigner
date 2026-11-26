import * as React from 'react';
import { CommandBarButton, mergeStyleSets } from '@fluentui/react';
import * as strings from 'PageDesignApplicationCustomizerStrings';
import { PageDesignService } from '../services/PageDesignService';
import { PageDesignPanel } from './PageDesignPanel';

export interface IPageDesignBarProps {
  service: PageDesignService;
}

const classes = mergeStyleSets({
  bar: {
    display: 'flex',
    justifyContent: 'flex-end',
    padding: '0 16px',
    background: '#faf9f8',
    borderBottom: '1px solid #edebe9'
  }
});

export const PageDesignBar: React.FC<IPageDesignBarProps> = ({ service }) => {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <div className={classes.bar}>
        <CommandBarButton
          iconProps={{ iconName: 'Design' }}
          text={strings.ButtonText}
          onClick={() => setOpen(true)}
        />
      </div>
      {open && <PageDesignPanel service={service} onDismiss={() => setOpen(false)} />}
    </>
  );
};

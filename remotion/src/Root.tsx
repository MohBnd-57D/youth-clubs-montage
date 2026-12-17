import React from 'react';
import {Composition} from 'remotion';
import {Montage} from './Montage';
import {Props} from './lib';
// props.json ينسخه 06_render.sh من <work>/build/props.json (للاستوديو)؛ الإخراج يمرّره بـ--props
import defaults from './props.json';

export const Root: React.FC = () => (
  <Composition
    id="Montage"
    component={Montage as unknown as React.FC<Record<string, unknown>>}
    defaultProps={defaults as unknown as Record<string, unknown>}
    durationInFrames={300} fps={30} width={1920} height={1080}
    calculateMetadata={({props}) => {
      const p = props as unknown as Props;
      return {durationInFrames: Math.max(1, p.durationInFrames), fps: p.fps, width: p.w, height: p.h};
    }}
  />
);

import React, {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';

const SAMPLE = 'ӘҒҚҢӨҰҮІҺәғқңөұүіһ₸0123456789АБВ';
/** Blocks rendering until all Montserrat weights incl. Kazakh glyph subsets are loaded */
export const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all(['500', '600', '700', '800', '900'].map((w) => document.fonts.load(`${w} 40px Montserrat`, SAMPLE)))
      .then(() => document.fonts.ready)
      .then(() => {
        setReady(true);
        continueRender(handle);
      });
  }, [handle]);
  return ready ? <>{children}</> : null;
};

import {registerRoot, Composition} from 'remotion';
import {Main, DURATION} from './Main';
import {Cover} from './Cover';
registerRoot(() => (<>
  <Composition id="Orbulaq" component={Main} durationInFrames={Math.round(DURATION * 30)} fps={30} width={1080} height={1920} />
  <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} />
</>));

import {registerRoot, Composition} from 'remotion';
import {ShotComp} from './ShotComp';
import {SHOTS} from './shots';
registerRoot(() => <>{Object.entries(SHOTS).map(([id, s]) => (
  <Composition key={id} id={id} component={ShotComp} defaultProps={{id}} durationInFrames={Math.round(s.sec * 30)} fps={30} width={1080} height={1920} />))}</>);

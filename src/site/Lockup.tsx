import markArt from '../assets/art/mark.svg?url';

/** The logo with the name beside it. The name breaks into two lines where there is little room. */
export const Lockup = () => (
  <>
    <img src={markArt} width="64" height="44" alt="" />
    <span>The Playful <span>Peacock</span></span>
  </>
);

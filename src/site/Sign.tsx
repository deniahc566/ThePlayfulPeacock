import roofArt from '../assets/art/roof.svg?url';
import signArt from '../assets/art/sign.svg?url';

/** The roof sign. Steel and building are one still picture, the tubes another, and the eye is live so it can wink. */
export const Sign = ({ label }: { label: string }) => (
  <div class="sign" role="img" aria-label={label}>
    <img src={roofArt} width="1380" height="1500" alt="" />
    <img class="tubes" src={signArt} width="1380" height="990" alt="" fetchpriority="high" />
    <svg class="tubes" viewBox="140 30 1380 990" fill="none" stroke-linecap="round" aria-hidden="true">
      <g transform="translate(300 142)">
        <path class="off" d="M-14 4a7 7 0 1 0 14 0a7 7 0 1 0-14 0M-17 5C-11 13-1 13 5 5" />
        <path class="eye" d="M-14 4a7 7 0 1 0 14 0a7 7 0 1 0-14 0" />
        <path class="wink" d="M-17 5C-11 13-1 13 5 5" />
      </g>
    </svg>
  </div>
);

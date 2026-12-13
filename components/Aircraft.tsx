import React from "react";

// Plan view, nose pointing right. Both nacelles sit forward of the swept wing.
export function Aircraft() {
  return <g strokeLinejoin="round" strokeWidth=".7" stroke="#766b55">
    <path fill="#d2c4a8" d="M7 -2.6 L-9 -21.2 Q-10 -22 -12 -21.4 L-7 -4 -15 -3 -20 -10 -22 -10 -20 -1.6 Q-25 0 -20 1.6 L-22 10 -20 10 -15 3 -7 4 -12 21.4 Q-10 22 -9 21.2 L7 2.6Z"/>
    <g fill="#e1d7c3"><rect x="-2" y="-11" width="8" height="3.3" rx="1.5"/><rect x="-2" y="7.7" width="8" height="3.3" rx="1.5"/></g>
    <path fill="#eee7d9" d="M24 0Q21 -3 13 -3L-9 -2.6 -21 -1Q-23 0 -21 1L-9 2.6 13 3Q21 3 24 0Z"/>
    <path d="M18 -1.8Q20 0 18 1.8M-19 0h8" fill="none" stroke="#514d46" strokeWidth="1.1"/>
  </g>;
}

import Sculpture from "./Sculpture";
import { Fragment } from "react";
export default function Scene({
  note = "SMALL COMPONENTS.\nTHOUGHTFUL CONNECTIONS.",
  figure = "FIG. 01 / BUILT FROM THE INSIDE OUT",
}: {
  note?: string;
  figure?: string;
}) {
  return (
    <div className="scene-wrap">
      <Sculpture kind="hero" />
      {note && <div className="scene-note">
        <span className="tiny-cross">+</span>{" "}
        {note.split("\n").map((line, i) => (
          <Fragment key={i}>
            {i > 0 && <br />}
            {line}
          </Fragment>
        ))}
      </div>}
      {figure && <span className="hero-figure">{figure}</span>}
    </div>
  );
}

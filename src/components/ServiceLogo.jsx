import { useState } from "react";
import logos from "../logos.json";

export default function ServiceLogo({service}) {
  const [failed, setFailed] = useState(false);
  const src = logos[service.rawName];
  return <span className="rm-logo" aria-hidden="true">
    {src && !failed
      ? <img src={src} alt="" width="28" height="28" onError={() => setFailed(true)} />
      : service.rawName === "videocdn.tv" ? <i className="fa-solid fa-film" />
      : service.name.slice(0, 2).toUpperCase()}
  </span>;
}

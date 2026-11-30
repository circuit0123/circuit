"use client";

import { Skeleton, StepTransition } from "@circuit/ui";
import { useOnboarding } from "@/data";
import { useUiV2 } from "@/lib/uiV2";
import { Centered } from "../Centered";
import { OffersV5 } from "../v5/onboarding/OffersV5";
import { PhotoV5 } from "../v5/onboarding/PhotoV5";
import { ReadyV5 } from "../v5/onboarding/ReadyV5";
import { RoleV5 } from "../v5/onboarding/RoleV5";
import { StepCount } from "./OnboardingStep";
import { Age } from "./Age";
import { Colour } from "./Colour";
import { Name } from "./Name";
import { Needs } from "./Needs";
import { Offers } from "./Offers";
import { Organisation } from "./Organisation";
import { Photo } from "./Photo";
import { Ready } from "./Ready";
import { Role } from "./Role";
import { Safety } from "./Safety";
import { Where } from "./Where";
import { Work } from "./Work";

/** Sign-up steps 4–14, one screen at a time. The flow decides which screen; each screen asks one thing. */
export function Onboarding() {
  const v2 = useUiV2();
  const flow = useOnboarding({ merged: v2 });
  if (!flow.ready) return <Centered><Skeleton className="h-10 w-2/3" /><Skeleton className="h-24" /></Centered>;
  const screen = (() => {
    switch (flow.current) {
      case "name": return <Name flow={flow} />;
      case "role": return v2 ? <RoleV5 flow={flow} /> : <Role flow={flow} />;
      case "age": return <Age flow={flow} />;
      case "safety": return <Safety flow={flow} />;
      case "where": return <Where flow={flow} />;
      case "work": return <Work flow={flow} />;
      case "offers": return v2 ? <OffersV5 flow={flow} /> : <Offers flow={flow} />;
      case "needs": return <Needs flow={flow} />;
      case "organisation": return <Organisation flow={flow} />;
      case "photo": return v2 ? <PhotoV5 flow={flow} /> : <Photo flow={flow} />;
      case "colour": return <Colour flow={flow} />;
      default: return v2 ? <ReadyV5 flow={flow} /> : <Ready flow={flow} />; // "ready", and anything the flow doesn't know ends here rather than on a blank screen
    }
  })();
  return <StepCount.Provider value={flow.step}><StepTransition stepKey={flow.current} direction={flow.direction}>{screen}</StepTransition></StepCount.Provider>;
}

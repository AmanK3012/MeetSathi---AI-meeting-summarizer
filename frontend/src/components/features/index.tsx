import { SectionHeader, Serif } from "@/components/SectionHeader";
import { LiveTranscription } from "./LiveTranscription";
import { Summary } from "./Summary";
import { Decisions } from "./Decisions";
import { ActionItems } from "./ActionItems";
import { TopicTimeline } from "./TopicTimeline";
import { MeetingSearch } from "./MeetingSearch";

export function Features() {
  return (
    <div id="features" className="scroll-mt-32">
      <section className="mx-auto max-w-7xl px-6 pt-24 lg:pt-28">
        <SectionHeader
          eyebrow="Everything in one place"
          title={
            <>
              Six AI superpowers.
              <br />
              <Serif className="text-gradient">Zero busywork.</Serif>
            </>
          }
          subtitle="Meetसाथी runs four specialized models in parallel so nothing about your meeting is lost — from the first word spoken to the last decision made."
        />
      </section>

      <div className="mt-10 mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 flex flex-col gap-12 lg:gap-16">
        <LiveTranscription />
        <Summary />
        <Decisions />
        <ActionItems />
        <TopicTimeline />
        <MeetingSearch />
      </div>
    </div>
  );
}

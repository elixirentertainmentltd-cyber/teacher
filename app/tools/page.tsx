import type { Metadata } from "next";
import ClassroomTools from "@/components/ClassroomTools";
import Activities from "@/components/Activities";
import { Sticker } from "@/components/Stationery";
export const metadata: Metadata = { title: "Classroom tools", description: "Free classroom tools from Teach Me a Lesson." };
export default function ToolsPage() {
  return <>
    <section className="notebook inside"><div className="container">
      <div><h1>Classroom <span>tools</span></h1>
        <p>Play a word game, settle the class or set a timer for your next activity.</p>
      </div><Sticker kind={3}/>
    </div></section>
    <section className="container play"><Activities/></section>
    <ClassroomTools/>
  </>;
}

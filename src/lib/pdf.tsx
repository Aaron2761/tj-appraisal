import React from "react";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { LOGO_DATA_URI } from "./logo";
import { COMPANY, SCALE, scoreLabel, type Appraisal, type Group } from "./types";

Font.registerHyphenationCallback((w) => [w]); // never split words with hyphens

const RED = "#d42f14", OLIVE = "#6a6914", TINT = "#fff3f0", LINE = "#9a9a9a";

/** The built-in PDF fonts only cover Western characters: keep those, simplify the rest. */
const t = (v?: string | null) =>
  (v ?? "").normalize("NFC").replace(/[^\u0009\u000A\u000D -~ -ÿ–—‘’“”•…]/g, (c) => {
    const base = c.normalize("NFD").replace(/[̀-ͯ]/g, "");
    return /^[ -~ -ÿ]*$/.test(base) ? base : "";
  });
const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString("en-GB") : "");

const st = StyleSheet.create({
  page: { paddingTop: 28, paddingBottom: 46, paddingHorizontal: 30, fontFamily: "Helvetica", fontSize: 9, color: "#1c1917", lineHeight: 1.3 },
  head: { flexDirection: "row", alignItems: "center", borderBottomWidth: 2, borderBottomColor: RED, paddingBottom: 8, marginBottom: 10 },
  logo: { width: 52, height: 52, marginRight: 12 },
  company: { fontSize: 9, color: OLIVE, fontFamily: "Helvetica-Bold", letterSpacing: 1 },
  title: { fontSize: 16, lineHeight: 1.25, fontFamily: "Helvetica-Bold", color: "#1c1917", marginTop: 2, marginBottom: 3 },
  sub: { fontSize: 9, color: "#57534e" },
  details: { flexDirection: "row", flexWrap: "wrap", borderWidth: 1, borderColor: LINE },
  cell: { width: "50%", flexDirection: "row", padding: 5, borderBottomWidth: 1, borderBottomColor: "#ddd" },
  k: { fontFamily: "Helvetica-Bold", width: 128, color: "#44403c" },
  v: { flex: 1 },
  scale: { flexDirection: "row", marginTop: 8, marginBottom: 2 },
  scaleBox: { flex: 1, borderWidth: 1, borderColor: LINE, padding: 4, marginRight: 4, backgroundColor: "#fafaf9" },
  bar: { backgroundColor: RED, color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 9.5, paddingVertical: 4, paddingHorizontal: 8, marginTop: 12, marginBottom: 6 },
  q: { fontFamily: "Helvetica-Bold", marginBottom: 3 },
  box: { borderWidth: 1, borderColor: LINE, padding: 6, minHeight: 42, marginBottom: 8 },
  tbl: { borderWidth: 1, borderColor: LINE },
  tr: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#ccc" },
  th: { backgroundColor: "#f5f5f4", fontFamily: "Helvetica-Bold", padding: 4, borderRightWidth: 1, borderRightColor: "#ccc" },
  td: { padding: 4, borderRightWidth: 1, borderRightColor: "#ccc", justifyContent: "center" },
  grp: { backgroundColor: TINT, fontFamily: "Helvetica-Bold", padding: 4, textDecoration: "underline" },
  c1: { width: "30%" }, c2: { width: "18%" }, c3: { width: "18%" }, c4: { width: "34%", borderRightWidth: 0 },
  mark: { width: 9, height: 9, borderWidth: 1, borderColor: "#444", marginRight: 6, alignItems: "center", justifyContent: "center" },
  markOn: { backgroundColor: RED, borderColor: RED },
  sig: { flexDirection: "row", marginTop: 14 },
  sigBox: { flex: 1, borderWidth: 1, borderColor: LINE, padding: 6, marginRight: 4, minHeight: 58 },
  sigName: { fontFamily: "Helvetica-Oblique", fontSize: 12, lineHeight: 1.3, marginTop: 6, marginBottom: 4 },
  foot: { position: "absolute", bottom: 20, left: 30, right: 30, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: "#78716c", borderTopWidth: 0.5, borderTopColor: "#bbb", paddingTop: 4 },
});

function Rows({ groups, a, showMgr }: { groups: Group[]; a: Appraisal; showMgr: boolean }) {
  return (
    <View style={st.tbl}>
      <View style={st.tr} fixed>
        <Text style={[st.th, st.c1]}>Contribution / Competency</Text>
        <Text style={[st.th, st.c2]}>Staff Score</Text>
        <Text style={[st.th, st.c3]}>Manager Score</Text>
        <Text style={[st.th, st.c4]}>Remarks</Text>
      </View>
      {groups.map((g) => (
        <View key={g.title}>
          <Text style={st.grp} minPresenceAhead={40}>{t(g.title)}</Text>
          {g.items.map((i) => {
            const s = a.self.scores?.[i.id], m = showMgr ? a.manager.scores?.[i.id] : undefined;
            const sr = a.self.remarks?.[i.id], mr = showMgr ? a.manager.remarks?.[i.id] : "";
            return (
              <View key={i.id} style={st.tr} wrap={false}>
                <Text style={[st.td, st.c1]}>{t(i.label)}</Text>
                <Text style={[st.td, st.c2, { fontSize: 8.5 }]}>{s ? scoreLabel(s) : ""}</Text>
                <Text style={[st.td, st.c3, { fontSize: 8.5 }]}>{m ? scoreLabel(m) : ""}</Text>
                <View style={[st.td, st.c4]}>
                  {sr ? <Text style={{ fontSize: 8 }}>Staff: {t(sr)}</Text> : null}
                  {mr ? <Text style={{ fontSize: 8 }}>Manager: {t(mr)}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function FormPage({ a, showMgr, safe }: { a: Appraisal; showMgr: boolean; safe?: boolean }) {
  const final = showMgr ? a.manager.final : undefined;
  const career = showMgr ? (a.manager.career ?? []) : [];
  const careerRows = Array.from({ length: 5 }, (_, i) => career[i] ?? { area: "", training: "", duration: "" });
  return (
    <Page size="A4" style={st.page}>
      <View style={st.head}>
        {safe ? null : <Image src={LOGO_DATA_URI} style={st.logo} />}
        <View>
          <Text style={st.company}>{t(COMPANY).toUpperCase()}</Text>
          <Text style={st.title}>Annual Employee Performance Evaluation Form</Text>
          <Text style={st.sub}>Evaluation period: {t(a.period)}</Text>
        </View>
      </View>

      <View style={st.details}>
        {[["Full Name", a.employee_name], ["Unit/Department/Division", a.department], ["Job Title", a.job_title], ["Date of Employment", a.date_of_employment],
          ["Line Manager", a.manager_name], ["Form Status", a.status === "draft" ? "In progress" : a.status === "submitted" ? "Submitted" : a.status === "reviewed" ? "Manager reviewed" : "Completed"]].map(([k, v]) => (
          <View key={k} style={st.cell}><Text style={st.k}>{k}:</Text><Text style={st.v}>{t(v)}</Text></View>
        ))}
      </View>

      <View style={st.scale}>
        {SCALE.map((x) => (<View key={x.v} style={st.scaleBox}><Text style={{ fontFamily: "Helvetica-Bold" }}>{x.label}</Text></View>))}
      </View>

      <Text style={st.bar}>SECTION A: SELF ASSESSMENT / PERSONAL DEVELOPMENT REVIEW (completed by appraisee)</Text>
      <Text style={st.q}>1. List some outstanding targets / responsibilities and achievements performed by you during the period under review.</Text>
      <View style={st.box}><Text>{t(a.self.achievements)}</Text></View>
      <Text style={st.q}>2. Give any suggestions you may have that will enhance your job, your department, and {t(COMPANY)}.</Text>
      <View style={st.box}><Text>{t(a.self.suggestions)}</Text></View>

      <Text style={st.bar} minPresenceAhead={80}>SECTION B - 1. KEY CONTRIBUTIONS</Text>
      <Rows groups={a.template.indicators} a={a} showMgr={showMgr} />
      <Text style={st.bar} minPresenceAhead={80}>SECTION B - 2. COMPETENCY RATING</Text>
      <Rows groups={a.template.competencies} a={a} showMgr={showMgr} />

      <View wrap={false}>
        <Text style={st.bar}>FINAL RATINGS (Manager)</Text>
        <View style={st.tbl}>
          {SCALE.map((x) => (
            <View key={x.v} style={[st.tr, { alignItems: "center", padding: 4 }]}>
              <View style={[st.mark, final === x.v ? st.markOn : {}]}>{final === x.v ? <Text style={{ color: "#fff", fontSize: 7, fontFamily: "Helvetica-Bold" }}>X</Text> : null}</View>
              <Text style={final === x.v ? { fontFamily: "Helvetica-Bold" } : {}}>{x.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View wrap={false}>
        <Text style={st.bar}>COMMENTS</Text>
        <Text style={st.q}>Employee&apos;s comments (if any):</Text>
        <View style={st.box}><Text>{t(a.self.comments)}</Text></View>
        <Text style={st.q}>Manager&apos;s comments:</Text>
        <View style={st.box}><Text>{showMgr ? t(a.manager.comments) : ""}</Text></View>
      </View>

      <View wrap={false}>
        <Text style={st.bar}>CAREER DEVELOPMENT PLANS / NEEDS</Text>
        <View style={st.tbl}>
          <View style={st.tr}>
            <Text style={[st.th, { width: "36%" }]}>Area for Development</Text>
            <Text style={[st.th, { width: "44%" }]}>Training / Course to be Attended</Text>
            <Text style={[st.th, { width: "20%", borderRightWidth: 0 }]}>Duration</Text>
          </View>
          {careerRows.map((c, i) => (
            <View key={i} style={[st.tr, { minHeight: 18 }]}>
              <Text style={[st.td, { width: "36%" }]}>{t(c.area)}</Text>
              <Text style={[st.td, { width: "44%" }]}>{t(c.training)}</Text>
              <Text style={[st.td, { width: "20%", borderRightWidth: 0 }]}>{t(c.duration)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={st.sig} wrap={false}>
        {[["Employee's Sign & Date", a.self.signedName, a.self.signedAt, a.self.signature], ["Line Manager (LM) Sign & Date", showMgr ? a.manager.signedName : "", showMgr ? a.manager.signedAt : "", showMgr ? a.manager.signature : ""],
          ["HR Manager's Sign & Date", showMgr ? a.hr.signedName : "", showMgr ? a.hr.signedAt : "", showMgr ? a.hr.signature : ""]].map(([k, n, d, g]) => (
          <View key={k} style={st.sigBox}>
            <Text style={{ fontSize: 8, color: "#57534e" }}>{k}</Text>
            {g && !safe ? <Image src={g} style={{ width: "100%", height: 38, marginTop: 4, objectFit: "contain", objectPosition: "left" }} /> : <Text style={st.sigName}>{t(n)}</Text>}
            {g && !safe && n ? <Text style={{ fontSize: 8, color: "#1c1917" }}>{t(n)}</Text> : null}
            <Text style={{ fontSize: 8, color: "#57534e" }}>{fmt(d)}</Text>
          </View>
        ))}
      </View>

      <View style={st.foot} fixed>
        <Text>{t(COMPANY)} - {t(a.employee_name)} - Confidential</Text>
        <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
    </Page>
  );
}

export type PdfItem = { a: Appraisal; showMgr: boolean };

export async function renderForms(items: PdfItem[]): Promise<Buffer> {
  const build = (safe: boolean) => (
    <Document title="Annual Employee Performance Evaluation" author={COMPANY}>
      {items.map((x) => <FormPage key={x.a.id} a={x.a} showMgr={x.showMgr} safe={safe} />)}
    </Document>
  );
  try { return await renderToBuffer(build(false)); }
  catch (e) {
    // If an image (logo / signature) cannot be read, still produce the PDF without pictures.
    console.error("PDF render failed, retrying without images:", e);
    return renderToBuffer(build(true));
  }
}

export const safeName = (s: string) => s.replace(/[^\w]+/g, "_").replace(/^_+|_+$/g, "") || "form";

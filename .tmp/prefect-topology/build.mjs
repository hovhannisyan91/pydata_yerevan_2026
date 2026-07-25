import fs from "node:fs/promises";
import path from "node:path";

import { Presentation, PresentationFile } from "@oai/artifact-tool";
import {
  createSlideContext,
  saveBlobToFile,
} from "/Users/karen/.codex/plugins/cache/openai-primary-runtime/presentations/26.723.12215/skills/presentations/container_tools/artifact_tool_utils.mjs";

const ROOT = "/Users/karen/Desktop/pydata_yerevan_2026";
const TMP = path.join(ROOT, ".tmp/prefect-topology");
const OUTPUT = path.join(ROOT, "slides/imgs/diagrams");
const FINAL_PPTX = path.join(ROOT, "slides/pydata_yerevan_2026_prefect_demo.pptx");
const W = 1600;
const H = 900;

const C = {
  bg: "#F8FAFC",
  white: "#FFFFFF",
  ink: "#172033",
  muted: "#526174",
  faint: "#E8EEF5",
  line: "#D5DFEA",
  blue: "#2563EB",
  blueSoft: "#EAF1FF",
  teal: "#0F9488",
  tealSoft: "#E6F7F4",
  purple: "#6D28D9",
  purpleSoft: "#F1EAFE",
  orange: "#F97316",
  orangeSoft: "#FFF0E6",
  green: "#16A36A",
  greenSoft: "#E8F8F0",
  red: "#DC4955",
  redSoft: "#FDECEE",
  slate: "#8795A8",
};

const presentation = Presentation.create({ slideSize: { width: W, height: H } });
const ctx = createSlideContext(presentation, {
  slideSize: { width: W, height: H },
  workspaceDir: TMP,
  outputDir: OUTPUT,
  titleFont: "Aptos Display",
  bodyFont: "Aptos",
});

function addText(slide, text, left, top, width, height, options = {}) {
  return ctx.addText(slide, {
    text,
    left,
    top,
    width,
    height,
    fontSize: options.size ?? 24,
    color: options.color ?? C.ink,
    bold: options.bold ?? false,
    align: options.align ?? "left",
    valign: options.valign ?? "middle",
    typeface: options.face ?? ctx.fonts.body,
    insets: options.insets ?? { left: 4, right: 4, top: 2, bottom: 2 },
    name: options.name,
  });
}

function addRounded(slide, left, top, width, height, options = {}) {
  const shape = slide.shapes.add({
    geometry: "roundRect",
    name: options.name,
    position: { left, top, width, height },
    fill: options.fill ?? C.white,
    line: {
      style: options.lineStyle ?? "solid",
      fill: options.line ?? C.line,
      width: options.lineWidth ?? 2,
    },
    borderRadius: options.radius ?? "rounded-2xl",
    shadow: options.shadow ?? "shadow-sm",
  });
  return shape;
}

function addCircle(slide, left, top, size, fill, text, textColor = C.white) {
  const circle = slide.shapes.add({
    geometry: "ellipse",
    position: { left, top, width: size, height: size },
    fill,
    line: { style: "solid", fill, width: 0 },
  });
  circle.text = String(text);
  circle.text.fontSize = 22;
  circle.text.bold = true;
  circle.text.color = textColor;
  circle.text.alignment = "center";
  circle.text.verticalAlignment = "middle";
  circle.text.insets = { left: 0, right: 0, top: 0, bottom: 0 };
  return circle;
}

function addArrow(slide, left, top, width, height, color = C.slate, direction = "right") {
  return slide.shapes.add({
    geometry: direction === "down" ? "downArrow" : "rightArrow",
    position: { left, top, width, height },
    fill: color,
    line: { style: "solid", fill: color, width: 0 },
  });
}

function addRule(slide, left, top, width, color = C.line, weight = 2) {
  return slide.shapes.add({
    geometry: "line",
    position: { left, top, width, height: 0 },
    fill: "none",
    line: { style: "solid", fill: color, width: weight },
  });
}

function baseSlide(number, title, subtitle = "") {
  const slide = presentation.slides.add();
  slide.background.fill = C.bg;
  addText(slide, String(number).padStart(2, "0"), 72, 44, 65, 38, {
    size: 18,
    bold: true,
    color: C.purple,
  });
  addText(slide, title, 72, 84, 1320, 74, {
    size: 48,
    bold: true,
    face: ctx.fonts.title,
  });
  if (subtitle) {
    addText(slide, subtitle, 76, 158, 1335, 42, { size: 23, color: C.muted });
  }
  addText(slide, "PyData Yerevan 2026", 1292, 54, 232, 30, {
    size: 16,
    color: C.slate,
    align: "right",
  });
  return slide;
}

async function addIcon(slide, icon, left, top, size, color) {
  return ctx.addLucideIcon(slide, {
    icon,
    left,
    top,
    width: size,
    height: size,
    color,
    strokeWidth: 2.2,
    alt: `${icon} icon`,
  });
}

async function addStepCard(slide, spec) {
  addRounded(slide, spec.left, spec.top, spec.width, spec.height, {
    line: spec.color,
    lineWidth: 1.5,
    shadow: "shadow-sm",
  });
  addCircle(slide, spec.left + 18, spec.top + 16, 38, spec.color, spec.number);
  addText(slide, spec.title, spec.left + 64, spec.top + 14, spec.width - 78, 46, {
    size: spec.titleSize ?? 23,
    bold: true,
    color: spec.color,
  });
  await addIcon(
    slide,
    spec.icon,
    spec.left + spec.width / 2 - 28,
    spec.top + 78,
    56,
    spec.color,
  );
  addRule(slide, spec.left + 22, spec.top + 152, spec.width - 44, C.faint, 1.5);
  addText(slide, spec.body, spec.left + 16, spec.top + 168, spec.width - 32, spec.height - 184, {
    size: spec.bodySize ?? 18,
    color: C.ink,
    align: "center",
    valign: "top",
  });
}

function addNotes(slide, lines, sources = []) {
  const text = [...lines, "", "[Sources]", ...sources.map((source) => `- ${source}`)].join("\n");
  slide.speakerNotes.textFrame.setText(text);
  slide.speakerNotes.setVisible(true);
}

// 01 — Title
{
  const slide = presentation.slides.add();
  slide.background.fill = C.bg;
  addRounded(slide, 68, 60, 1464, 780, {
    fill: C.white,
    line: C.faint,
    lineWidth: 1,
    shadow: "shadow-lg",
  });
  addText(slide, "BEYOND CRON", 118, 118, 320, 42, {
    size: 19,
    bold: true,
    color: C.teal,
  });
  addText(slide, "From Python scripts to\nproduction-ready workflows", 118, 192, 770, 220, {
    size: 62,
    bold: true,
    face: ctx.fonts.title,
    valign: "top",
  });
  addText(
    slide,
    "A compact, self-hosted Prefect demo with PostgreSQL, files, logs and Slack.",
    122,
    430,
    730,
    92,
    { size: 28, color: C.muted, valign: "top" },
  );
  addRounded(slide, 1015, 165, 330, 330, {
    fill: C.purpleSoft,
    line: "#D7C3FC",
    shadow: "shadow-none",
  });
  await addIcon(slide, "workflow", 1110, 235, 140, C.purple);
  addText(slide, "@flow", 1080, 388, 200, 56, {
    size: 38,
    bold: true,
    color: C.purple,
    face: ctx.fonts.mono,
    align: "center",
  });
  addRule(slide, 118, 636, 1360, C.faint, 2);
  addText(slide, "Karen Hovhannisyan", 122, 670, 520, 50, { size: 27, bold: true });
  addText(slide, "PyData Yerevan 2026", 122, 724, 520, 40, { size: 21, color: C.muted });
  addNotes(slide, ["Open with the operational problem: a useful script became important."], [
    "Repository materials supplied by the presenter.",
  ]);
}

// 02 — Agenda
{
  const slide = baseSlide(2, "One script, then the operational questions");
  const items = [
    ["01", "Mental model", "Tasks, flows and deployments", C.teal],
    ["02", "Execution", "Work pools and workers", C.blue],
    ["03", "Topology", "Two Docker services", C.purple],
    ["04", "Operations", "Configuration, logs and Slack", C.orange],
    ["05", "Demo", "Load, archive and export", C.green],
  ];
  items.forEach(([n, title, body, color], index) => {
    const y = 240 + index * 112;
    addCircle(slide, 108, y + 8, 56, color, n);
    addText(slide, title, 198, y, 360, 46, { size: 28, bold: true, color });
    addText(slide, body, 560, y, 720, 46, { size: 25, color: C.muted });
    if (index < items.length - 1) addRule(slide, 198, y + 70, 1160, C.faint, 1);
  });
  addNotes(slide, ["The talk follows one runnable repository rather than a product tour."]);
}

// 03 — Audience
{
  const slide = baseSlide(3, "Who already orchestrates Python work?");
  addText(slide, "A quick show of hands", 72, 190, 600, 42, {
    size: 24,
    bold: true,
    color: C.teal,
  });
  const prompts = [
    ["Workflow orchestrator", "Used any scheduler or orchestration platform", "network", C.purple],
    ["Important cron job", "Own a script that the business now depends on", "clock-3", C.orange],
    ["Failure recovery", "Have manually rerun a partially completed pipeline", "refresh-cw", C.red],
  ];
  for (let i = 0; i < prompts.length; i += 1) {
    const [title, body, icon, color] = prompts[i];
    const x = 92 + i * 500;
    addRounded(slide, x, 280, 430, 370, { line: color, lineWidth: 1.5 });
    await addIcon(slide, icon, x + 165, 335, 100, color);
    addText(slide, title, x + 34, 472, 362, 52, {
      size: 29,
      bold: true,
      color,
      align: "center",
    });
    addText(slide, body, x + 42, 542, 346, 84, {
      size: 21,
      color: C.muted,
      align: "center",
      valign: "top",
    });
  }
  addNotes(slide, ["Pause after each prompt and ask for hands. Keep this light and inclusive."]);
}

// 04 — What is Prefect?
{
  const slide = baseSlide(
    4,
    "What is Prefect?",
    "A Python workflow orchestration platform for observable, retryable and deployable work.",
  );
  const pillars = [
    ["Python first", "Write normal functions, then add orchestration where it helps.", "code-2", C.teal],
    ["Runtime states", "See scheduled, running, failed, retried and completed runs.", "activity", C.blue],
    ["Deployment model", "Separate workflow logic from when and where it executes.", "rocket", C.purple],
  ];
  for (let i = 0; i < pillars.length; i += 1) {
    const [title, body, icon, color] = pillars[i];
    const x = 90 + i * 505;
    addRounded(slide, x, 300, 440, 360, { line: color, lineWidth: 1.5 });
    await addIcon(slide, icon, x + 38, 338, 78, color);
    addText(slide, title, x + 136, 336, 270, 72, { size: 30, bold: true, color });
    addRule(slide, x + 38, 440, 364, C.faint, 1.5);
    addText(slide, body, x + 40, 475, 360, 130, {
      size: 23,
      color: C.muted,
      valign: "top",
    });
  }
  addText(slide, "Prefect provides orchestration primitives; your code still owns data correctness.", 190, 726, 1220, 48, {
    size: 23,
    bold: true,
    color: C.ink,
    align: "center",
  });
  addNotes(slide, ["Keep the definition neutral. Prefect does not replace sound data engineering."], [
    "https://docs.prefect.io/v3/concepts/flows",
    "https://docs.prefect.io/v3/concepts/tasks",
    "https://docs.prefect.io/v3/concepts/deployments",
  ]);
}

// 05 — Prefect workflow
{
  const slide = baseSlide(5, "A Python function becomes an operated workflow");
  const specs = [
    ["1", "Function", "code-2", "Business logic", C.teal],
    ["2", "Task", "list-checks", "Retryable unit", C.purple],
    ["3", "Flow", "workflow", "Orchestrates work", C.blue],
    ["4", "Deploy", "rocket", "Runnable config", C.orange],
    ["5", "Worker", "cog", "Starts the run", C.teal],
    ["6", "Flow run", "play-circle", "One execution", C.blue],
    ["7", "Observe", "chart-no-axes-combined", "States and logs", C.purple],
  ].map(([number, title, icon, body, color], index) => ({
    number,
    title,
    icon,
    body,
    color,
    left: 42 + index * 222,
    top: 248,
    width: 184,
    height: 286,
    titleSize: 21,
    bodySize: 18,
  }));
  for (let i = 0; i < specs.length - 1; i += 1) {
    addArrow(slide, specs[i].left + specs[i].width + 7, 365, 30, 28, C.slate);
  }
  for (const spec of specs) await addStepCard(slide, spec);
  addRounded(slide, 144, 620, 1312, 120, {
    fill: C.white,
    line: C.line,
    lineWidth: 1,
    shadow: "shadow-none",
  });
  const sinks = [
    ["PostgreSQL", "database", C.blue],
    ["Local logs", "file-text", C.teal],
    ["Slack", "bell", C.orange],
    ["Prefect UI", "monitor-dot", C.purple],
  ];
  for (let i = 0; i < sinks.length; i += 1) {
    const [label, icon, color] = sinks[i];
    const x = 220 + i * 326;
    await addIcon(slide, icon, x, 648, 52, color);
    addText(slide, label, x + 66, 650, 220, 48, { size: 21, bold: true, color });
  }
  addNotes(slide, ["Walk left to right. Code defines work; Prefect adds operation and visibility."], [
    "https://docs.prefect.io/v3/concepts/flows",
    "https://docs.prefect.io/v3/concepts/tasks",
    "https://docs.prefect.io/v3/concepts/deployments",
    "https://docs.prefect.io/v3/concepts/workers",
  ]);
}

// 06 — Self-hosted topology
{
  const slide = baseSlide(
    6,
    "The self-hosted topology has two services",
    "One PostgreSQL container and one Prefect container, with separate logical responsibilities.",
  );
  addArrow(slide, 274, 380, 58, 34, C.slate);
  addArrow(slide, 694, 380, 58, 34, C.slate);
  addArrow(slide, 1085, 380, 58, 34, C.slate);
  addRounded(slide, 42, 276, 235, 260, { line: C.teal, lineWidth: 1.5 });
  await addIcon(slide, "laptop", 112, 318, 94, C.teal);
  addText(slide, "Developer", 72, 430, 176, 42, {
    size: 27,
    bold: true,
    color: C.teal,
    align: "center",
  });
  addText(slide, "UI or CLI", 72, 480, 176, 32, { size: 20, color: C.muted, align: "center" });

  addRounded(slide, 334, 238, 750, 348, {
    fill: C.purpleSoft,
    line: "#CDB7F8",
    lineWidth: 1.5,
  });
  addText(slide, "prefect service", 374, 262, 300, 42, {
    size: 28,
    bold: true,
    color: C.purple,
  });
  const serviceParts = [
    ["API + UI", "monitor-dot", C.purple],
    ["Work pool", "layers-3", C.blue],
    ["Process worker", "cog", C.orange],
  ];
  for (let i = 0; i < serviceParts.length; i += 1) {
    const [label, icon, color] = serviceParts[i];
    const x = 372 + i * 230;
    addRounded(slide, x, 338, 196, 170, {
      fill: C.white,
      line: color,
      lineWidth: 1.2,
      shadow: "shadow-none",
    });
    await addIcon(slide, icon, x + 66, 364, 64, color);
    addText(slide, label, x + 18, 448, 160, 36, {
      size: 21,
      bold: true,
      color,
      align: "center",
    });
  }

  addRounded(slide, 1146, 276, 402, 260, { line: C.blue, lineWidth: 1.5 });
  await addIcon(slide, "database", 1190, 320, 88, C.blue);
  addText(slide, "postgres service", 1300, 315, 210, 44, {
    size: 27,
    bold: true,
    color: C.blue,
  });
  addText(slide, "prefect_metadata", 1300, 380, 210, 36, { size: 20, color: C.muted });
  addText(slide, "pydata_warehouse", 1300, 426, 210, 36, { size: 20, color: C.muted });

  const bottom = [
    ["input/ + archive/", "folder-input", C.teal],
    ["output/", "folder-output", C.blue],
    ["Slack webhook", "bell", C.orange],
  ];
  [455, 835, 1215].forEach((x) => addArrow(slide, x - 14, 604, 28, 42, C.slate, "down"));
  for (let i = 0; i < bottom.length; i += 1) {
    const [label, icon, color] = bottom[i];
    const x = 300 + i * 380;
    addRounded(slide, x, 654, 310, 108, {
      fill: C.white,
      line: color,
      lineWidth: 1,
      shadow: "shadow-none",
    });
    await addIcon(slide, icon, x + 30, 681, 50, color);
    addText(slide, label, x + 94, 682, 190, 48, { size: 21, bold: true, color });
  }
  addNotes(slide, ["Keep logical roles distinct even though API, UI and worker share one demo container."], [
    "Repository infrastructure/compose.yaml and infrastructure/postgres/init.sql.",
    "https://docs.prefect.io/v3/concepts/work-pools",
    "https://docs.prefect.io/v3/concepts/workers",
  ]);
}

// 07 — ETL workflow
{
  const slide = baseSlide(
    7,
    "Two flows complete the file round trip",
    "Archive only after a successful database commit; export remains independently runnable.",
  );
  addText(slide, "FLOW 1 · FILE → DATABASE", 88, 240, 420, 34, {
    size: 19,
    bold: true,
    color: C.teal,
  });
  addText(slide, "FLOW 2 · DATABASE → CSV", 88, 555, 420, 34, {
    size: 19,
    bold: true,
    color: C.blue,
  });
  const lane1 = [
    ["input/", "folder-input", C.teal],
    ["Read CSV / JSON", "files", C.purple],
    ["Validate columns", "badge-check", C.orange],
    ["Load PostgreSQL", "database", C.blue],
    ["shutil.move", "archive", C.green],
  ];
  const lane2 = [
    ["PostgreSQL", "database", C.blue],
    ["Fetch table", "table-2", C.purple],
    ["Write CSV", "file-spreadsheet", C.teal],
    ["output/", "folder-output", C.green],
  ];
  const drawLane = async (items, y, startX, width, gap) => {
    for (let i = 0; i < items.length - 1; i += 1) {
      addArrow(slide, startX + (i + 1) * (width + gap) - gap + 8, y + 72, gap - 16, 26, C.slate);
    }
    for (let i = 0; i < items.length; i += 1) {
      const [label, icon, color] = items[i];
      const x = startX + i * (width + gap);
      addRounded(slide, x, y, width, 170, { line: color, lineWidth: 1.2 });
      await addIcon(slide, icon, x + width / 2 - 30, y + 30, 60, color);
      addText(slide, label, x + 16, y + 105, width - 32, 40, {
        size: 20,
        bold: true,
        color,
        align: "center",
      });
    }
  };
  await drawLane(lane1, 292, 78, 248, 56);
  await drawLane(lane2, 610, 168, 280, 65);
  addRounded(slide, 1270, 516, 250, 82, {
    fill: C.redSoft,
    line: C.red,
    lineWidth: 1,
    shadow: "shadow-none",
  });
  addText(slide, "Failure → notify\nNo archive move", 1284, 528, 222, 60, {
    size: 19,
    bold: true,
    color: C.red,
    align: "center",
  });
  addNotes(slide, ["The archive move is deliberately after the database transaction."], [
    "Repository orchestration/flows/file_to_database.py.",
    "Repository orchestration/flows/database_to_csv.py.",
  ]);
}

// 08 — Configuration
{
  const slide = baseSlide(
    8,
    "Configuration becomes more specific from top to bottom",
    "Later layers override earlier ones; secrets stay in the real .env file.",
  );
  const layers = [
    ["1", "base.yaml", "Shared defaults", C.teal, 230, 300, 720],
    ["2", "development.yaml", "Environment behavior", C.blue, 300, 420, 650],
    ["3", ".env", "Credentials and machine values", C.orange, 370, 540, 580],
    ["4", "Flow parameters", "Values chosen for this run", C.purple, 440, 660, 510],
  ];
  for (let i = 0; i < layers.length - 1; i += 1) {
    const [, , , , left, top, width] = layers[i];
    addArrow(slide, left + width / 2 - 16, top + 93, 32, 46, C.slate, "down");
  }
  for (const [n, title, body, color, left, top, width] of layers) {
    addRounded(slide, left, top, width, 96, {
      fill: C.white,
      line: color,
      lineWidth: 1.5,
      shadow: "shadow-sm",
    });
    addCircle(slide, left + 22, top + 23, 50, color, n);
    addText(slide, title, left + 94, top + 16, 270, 38, {
      size: 25,
      bold: true,
      color,
    });
    addText(slide, body, left + 94, top + 52, width - 118, 30, {
      size: 19,
      color: C.muted,
    });
  }
  addRounded(slide, 1050, 334, 390, 330, {
    fill: C.orangeSoft,
    line: "#FDBA8C",
    lineWidth: 1.2,
  });
  await addIcon(slide, "shield-check", 1180, 375, 100, C.orange);
  addText(slide, "Secrets rule", 1120, 502, 250, 46, {
    size: 30,
    bold: true,
    color: C.orange,
    align: "center",
  });
  addText(slide, "Commit .env.example.\nNever commit the real .env.", 1100, 562, 290, 78, {
    size: 22,
    color: C.ink,
    align: "center",
    valign: "top",
  });
  addNotes(slide, ["Show precedence, then emphasize the real .env used by Docker and local runs."], [
    "Repository orchestration/configuration/loader.py and config/*.yaml.",
  ]);
}

// 09 — Building blocks
{
  const slide = baseSlide(9, "Seven building blocks form one execution story");
  const specs = [
    ["1", "Task", "list-checks", "Observable unit\nof work", C.teal],
    ["2", "Flow", "workflow", "Orchestrates\ntasks", C.purple],
    ["3", "Deployment", "rocket", "Runnable flow\nconfiguration", C.blue],
    ["4", "Work pool", "layers-3", "Queue and\ninfrastructure", C.teal],
    ["5", "Worker", "cog", "Polls and starts\nruns", C.orange],
    ["6", "Flow run", "play-circle", "One execution\nof a flow", C.blue],
    ["7", "Monitoring", "chart-no-axes-combined", "Observe and\nimprove", C.purple],
  ].map(([number, title, icon, body, color], index) => ({
    number,
    title,
    icon,
    body,
    color,
    left: 42 + index * 222,
    top: 275,
    width: 184,
    height: 310,
    titleSize: [20, 20, 16, 18, 20, 18, 16][index],
    bodySize: 18,
  }));
  for (let i = 0; i < specs.length - 1; i += 1) {
    addArrow(slide, specs[i].left + specs[i].width + 7, 405, 30, 28, C.slate);
  }
  for (const spec of specs) await addStepCard(slide, spec);
  addText(
    slide,
    "Deployment says how to run. Work pool receives work. Worker executes it.",
    190,
    665,
    1220,
    60,
    { size: 27, bold: true, color: C.ink, align: "center" },
  );
  addNotes(slide, ["Use this as the vocabulary recap before showing infrastructure."], [
    "https://docs.prefect.io/v3/concepts/tasks",
    "https://docs.prefect.io/v3/concepts/flows",
    "https://docs.prefect.io/v3/concepts/deployments",
    "https://docs.prefect.io/v3/concepts/work-pools",
    "https://docs.prefect.io/v3/concepts/workers",
  ]);
}

// 10 — Docker Compose
{
  const slide = baseSlide(
    10,
    "Docker Compose keeps the demo disposable",
    "One command starts the database, API/UI, deployments and worker.",
  );
  addArrow(slide, 750, 442, 100, 40, C.slate);
  const services = [
    {
      x: 110,
      color: C.blue,
      soft: C.blueSoft,
      icon: "database",
      title: "postgres",
      body: ["Port 5432", "pydata_warehouse", "prefect_metadata", "Persistent volume"],
    },
    {
      x: 870,
      color: C.purple,
      soft: C.purpleSoft,
      icon: "workflow",
      title: "prefect",
      body: ["Port 4200", "API + UI", "Deployments", "Process worker"],
    },
  ];
  for (const service of services) {
    addRounded(slide, service.x, 260, 620, 420, {
      fill: service.soft,
      line: service.color,
      lineWidth: 1.5,
      shadow: "shadow-md",
    });
    await addIcon(slide, service.icon, service.x + 48, 306, 100, service.color);
    addText(slide, service.title, service.x + 180, 312, 350, 62, {
      size: 40,
      bold: true,
      color: service.color,
    });
    for (let i = 0; i < service.body.length; i += 1) {
      addCircle(slide, service.x + 58, 432 + i * 54, 22, service.color, "•");
      addText(slide, service.body[i], service.x + 100, 422 + i * 54, 430, 42, {
        size: 23,
        color: C.ink,
      });
    }
  }
  addText(slide, "docker compose --env-file .env -f infrastructure/compose.yaml up --build -d", 220, 748, 1160, 48, {
    size: 22,
    bold: true,
    color: C.ink,
    face: ctx.fonts.mono,
    align: "center",
  });
  addNotes(slide, ["The demo intentionally uses only two services."], [
    "Repository infrastructure/compose.yaml.",
  ]);
}

// 11 — Logging
{
  const slide = baseSlide(
    11,
    "One event reaches both local logs and Prefect",
    "Local files support deep troubleshooting; the UI provides run context and history.",
  );
  addArrow(slide, 490, 418, 105, 38, C.slate);
  addArrow(slide, 1005, 418, 105, 38, C.slate);
  addRounded(slide, 88, 298, 400, 280, { line: C.teal, lineWidth: 1.5 });
  await addIcon(slide, "workflow", 228, 338, 110, C.teal);
  addText(slide, "Flow + tasks", 140, 472, 296, 48, {
    size: 31,
    bold: true,
    color: C.teal,
    align: "center",
  });
  addRounded(slide, 598, 278, 405, 320, {
    fill: C.purpleSoft,
    line: C.purple,
    lineWidth: 1.5,
  });
  await addIcon(slide, "message-square-text", 742, 322, 110, C.purple);
  addText(slide, "Shared log helper", 646, 466, 310, 48, {
    size: 30,
    bold: true,
    color: C.purple,
    align: "center",
  });
  addText(slide, "Important messages are mirrored", 654, 522, 294, 42, {
    size: 20,
    color: C.muted,
    align: "center",
  });
  const targets = [
    ["Prefect UI", "monitor-dot", C.blue, 1115, 255],
    ["application.log", "file-text", C.teal, 1115, 438],
    ["errors.log", "circle-alert", C.red, 1115, 621],
  ];
  for (const [label, icon, color, x, y] of targets) {
    addRounded(slide, x, y, 385, 132, {
      fill: C.white,
      line: color,
      lineWidth: 1.2,
      shadow: "shadow-sm",
    });
    await addIcon(slide, icon, x + 30, y + 34, 64, color);
    addText(slide, label, x + 118, y + 40, 230, 52, { size: 25, bold: true, color });
  }
  addNotes(slide, ["Differentiate run observability from detailed local application logs."], [
    "Repository orchestration/logger/logger.py.",
    "https://docs.prefect.io/v3/how-to-guides/workflows/add-logging",
  ]);
}

// 12 — Notifications
{
  const slide = baseSlide(
    12,
    "Every terminal state produces an operational message",
    "The same notification shape carries success context or a safe failure summary.",
  );
  addArrow(slide, 430, 416, 100, 38, C.slate);
  addArrow(slide, 1015, 416, 100, 38, C.slate);
  addRounded(slide, 90, 320, 340, 230, { line: C.purple, lineWidth: 1.5 });
  await addIcon(slide, "activity", 207, 352, 105, C.purple);
  addText(slide, "Flow terminal state", 125, 478, 270, 44, {
    size: 27,
    bold: true,
    color: C.purple,
    align: "center",
  });
  addRounded(slide, 535, 280, 475, 310, {
    fill: C.white,
    line: C.line,
    lineWidth: 1.2,
  });
  await addIcon(slide, "message-square-code", 700, 315, 110, C.blue);
  addText(slide, "Format message", 630, 448, 285, 48, {
    size: 30,
    bold: true,
    color: C.blue,
    align: "center",
  });
  addText(slide, "Status · run ID · rows · duration\nsource/target · error summary", 620, 510, 305, 64, {
    size: 20,
    color: C.muted,
    align: "center",
    valign: "top",
  });
  const outcomes = [
    ["COMPLETED", "circle-check-big", C.green, C.greenSoft, 1120, 260],
    ["FAILED", "circle-x", C.red, C.redSoft, 1120, 500],
  ];
  for (const [label, icon, color, soft, x, y] of outcomes) {
    addRounded(slide, x, y, 390, 190, {
      fill: soft,
      line: color,
      lineWidth: 1.2,
    });
    await addIcon(slide, icon, x + 38, y + 54, 80, color);
    addText(slide, label, x + 145, y + 54, 205, 48, {
      size: 30,
      bold: true,
      color,
    });
    addText(slide, "Slack webhook", x + 145, y + 108, 205, 34, { size: 20, color: C.muted });
  }
  addText(slide, "Notification delivery errors are logged without hiding the pipeline’s real state.", 180, 742, 1240, 48, {
    size: 23,
    bold: true,
    color: C.ink,
    align: "center",
  });
  addNotes(slide, ["Show one real success message and one real failure message during the demo."], [
    "Repository orchestration/notifications/slack.py.",
    "Repository orchestration/flows/file_to_database.py.",
    "Repository orchestration/flows/database_to_csv.py.",
  ]);
}

// 13 — Worker execution
{
  const slide = baseSlide(
    13,
    "The worker is the execution bridge",
    "It does not schedule work or store business data.",
  );
  const stages = [
    ["1", "Poll", "Work pool", "radio-tower", C.teal],
    ["2", "Claim", "Scheduled run", "hand", C.purple],
    ["3", "Launch", "Python subprocess", "square-terminal", C.orange],
    ["4", "Monitor", "Heartbeats + logs", "activity", C.blue],
    ["5", "Report", "Final state", "circle-check-big", C.green],
  ];
  for (let i = 0; i < stages.length - 1; i += 1) {
    addArrow(slide, 316 + i * 300, 425, 64, 32, C.slate);
  }
  for (let i = 0; i < stages.length; i += 1) {
    const [n, title, body, icon, color] = stages[i];
    const x = 70 + i * 300;
    addRounded(slide, x, 300, 246, 290, { line: color, lineWidth: 1.5 });
    addCircle(slide, x + 18, 318, 42, color, n);
    await addIcon(slide, icon, x + 83, 354, 80, color);
    addText(slide, title, x + 26, 464, 194, 42, {
      size: 28,
      bold: true,
      color,
      align: "center",
    });
    addText(slide, body, x + 28, 516, 190, 48, {
      size: 20,
      color: C.muted,
      align: "center",
      valign: "top",
    });
  }
  addRounded(slide, 300, 685, 1000, 82, {
    fill: C.blueSoft,
    line: "#BBD0FA",
    lineWidth: 1,
    shadow: "shadow-none",
  });
  addText(slide, "Prefect API schedules · Worker executes · PostgreSQL stores data", 350, 700, 900, 50, {
    size: 25,
    bold: true,
    color: C.blue,
    align: "center",
  });
  addNotes(slide, ["This is the worker goal in one slide: poll, launch, monitor, report."], [
    "https://docs.prefect.io/v3/concepts/workers",
    "https://docs.prefect.io/v3/concepts/deployments",
  ]);
}

// 14 — Live demo
{
  const slide = baseSlide(14, "Live demo: watch the two flows close the loop");
  const steps = [
    ["1", "Drop a CSV into input/", C.teal],
    ["2", "Run file-to-database", C.purple],
    ["3", "Inspect PostgreSQL + archive/", C.blue],
    ["4", "Run database-to-csv", C.orange],
    ["5", "Open output/ + Slack", C.green],
  ];
  for (let i = 0; i < steps.length; i += 1) {
    const [n, text, color] = steps[i];
    const y = 238 + i * 105;
    addCircle(slide, 190, y, 58, color, n);
    addText(slide, text, 282, y - 2, 900, 60, { size: 30, bold: true, color: C.ink });
    if (i < steps.length - 1) addRule(slide, 218, y + 69, 2, C.line, 2);
  }
  addRounded(slide, 1140, 276, 330, 330, {
    fill: C.purpleSoft,
    line: C.purple,
    lineWidth: 1.5,
  });
  await addIcon(slide, "play-circle", 1235, 334, 140, C.purple);
  addText(slide, "Prefect UI", 1195, 500, 220, 52, {
    size: 32,
    bold: true,
    color: C.purple,
    align: "center",
  });
  addNotes(slide, ["Keep DataGrip, Prefect UI, input/archive, output, and Slack ready before presenting."]);
}

// 15 — Checklist
{
  const slide = baseSlide(15, "A compact production checklist");
  const items = [
    ["Purpose", "Clear source, target and ownership"],
    ["Configuration", "Environment values outside code"],
    ["Secrets", "Real .env excluded from Git"],
    ["Idempotency", "Retries do not duplicate data"],
    ["Observability", "States, logs and run history"],
    ["Failure", "Safe archive and rerun behavior"],
    ["Deployment", "Version-controlled entry points"],
    ["Notifications", "Useful success and failure context"],
  ];
  for (let i = 0; i < items.length; i += 1) {
    const column = i % 2;
    const row = Math.floor(i / 2);
    const x = 100 + column * 760;
    const y = 230 + row * 132;
    addRounded(slide, x, y, 650, 104, {
      fill: C.white,
      line: i % 3 === 0 ? C.teal : i % 3 === 1 ? C.blue : C.purple,
      lineWidth: 1.2,
      shadow: "shadow-sm",
    });
    await addIcon(slide, "circle-check-big", x + 26, y + 27, 50, C.green);
    addText(slide, items[i][0], x + 98, y + 14, 190, 38, {
      size: 23,
      bold: true,
      color: C.ink,
    });
    addText(slide, items[i][1], x + 98, y + 53, 515, 36, {
      size: 19,
      color: C.muted,
    });
  }
  addText(slide, "Start small. Make failure visible. Keep the Python readable.", 250, 765, 1100, 52, {
    size: 30,
    bold: true,
    color: C.purple,
    align: "center",
  });
  addNotes(slide, ["Close by returning to the opening promise: ordinary Python, operated deliberately."]);
}

await fs.mkdir(OUTPUT, { recursive: true });
await fs.mkdir(TMP, { recursive: true });
await fs.mkdir(path.join(TMP, "rendered"), { recursive: true });

const imageNames = {
  5: "05_prefect_workflow.png",
  6: "06_self_hosted_topology.png",
  7: "07_etl_workflow.png",
  8: "08_configuration_hierarchy.png",
  9: "09_prefect_building_blocks.png",
  10: "10_docker_compose.png",
  11: "11_logging_architecture.png",
  12: "12_notifications.png",
  13: "13_worker_execution.png",
};

for (const [index, slide] of presentation.slides.items.entries()) {
  const number = index + 1;
  const layout = await slide.export({ format: "layout" });
  await fs.writeFile(
    path.join(TMP, `slide-${String(number).padStart(2, "0")}.layout.json`),
    await layout.text(),
  );
  const png = await presentation.export({ slide, format: "png", scale: 1 });
  await saveBlobToFile(
    png,
    path.join(TMP, "rendered", `slide-${String(number).padStart(2, "0")}.png`),
  );
  if (imageNames[number]) {
    await saveBlobToFile(png, path.join(OUTPUT, imageNames[number]));
  }
}

const montage = await presentation.export({ format: "webp", montage: true, scale: 1 });
await saveBlobToFile(montage, path.join(TMP, "montage.webp"));

const snapshot = await presentation.inspect({
  kind: "slide,textbox,shape,image",
  maxChars: 30000,
});
await fs.writeFile(path.join(TMP, "inspection.ndjson"), snapshot.ndjson);

const pptx = await PresentationFile.exportPptx(presentation);
await pptx.save(FINAL_PPTX);

console.log(JSON.stringify({ slides: presentation.slides.items.length, FINAL_PPTX, OUTPUT }, null, 2));

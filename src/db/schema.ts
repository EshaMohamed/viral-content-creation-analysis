import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  FactoryAudioPlan,
  FactoryScene,
  FactoryUnderstanding,
} from "../../server/types.ts";
import type {
  ContentGenerationResult,
  VideoAnalysisResult,
} from "../../server/types.ts";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  email: text("email").notNull(),
  displayName: text("display_name"),
  photoUrl: text("photo_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const projects = pgTable(
  "projects",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    title: text("title").notNull(),
    scriptText: text("script_text").notNull(),
    aspectRatio: text("aspect_ratio").notNull().default("9:16"),
    mode: text("mode").notNull().default("autonomous"),
    visualStyle: text("visual_style")
      .notNull()
      .default("Cinematic Futuristic Studio"),
    tone: text("tone").notNull().default("Conversational"),
    niche: text("niche").notNull().default(""),
    status: text("status").notNull().default("draft"),
    hookScore: integer("hook_score"),
    analysisJson: jsonb("analysis_json").$type<VideoAnalysisResult | null>(),
    understandingJson:
      jsonb("understanding_json").$type<FactoryUnderstanding | null>(),
    scenesJson: jsonb("scenes_json")
      .$type<FactoryScene[]>()
      .notNull()
      .default([]),
    audioPlanJson: jsonb("audio_plan_json").$type<FactoryAudioPlan | null>(),
    approvedAt: timestamp("approved_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userUpdatedIdx: index("projects_user_updated_idx").on(
      table.userId,
      table.updatedAt,
    ),
  }),
);

export const generatedScripts = pgTable(
  "generated_scripts",
  {
    id: serial("id").primaryKey(),
    projectId: text("project_id")
      .references(() => projects.id, { onDelete: "cascade" })
      .notNull(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    language: text("language").notNull(),
    tone: text("tone").notNull().default("Conversational"),
    niche: text("niche").notNull().default(""),
    contentJson: jsonb("content_json")
      .$type<ContentGenerationResult>()
      .notNull(),
    bestHookScore: integer("best_hook_score"),
    bestAvgFactor: integer("best_avg_factor"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    projectLanguageUnique: uniqueIndex(
      "generated_scripts_project_lang_uidx",
    ).on(table.projectId, table.language),
    userIdx: index("generated_scripts_user_idx").on(table.userId),
  }),
);

export const userSettings = pgTable("user_settings", {
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .primaryKey(),
  defaultMode: text("default_mode").notNull().default("autonomous"),
  defaultTone: text("default_tone").notNull().default("Conversational"),
  defaultVisualStyle: text("default_visual_style")
    .notNull()
    .default("Cinematic Futuristic Studio"),
  highQuality3d: boolean("high_quality_3d").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  projects: many(projects),
  generatedScripts: many(generatedScripts),
  settings: one(userSettings, {
    fields: [users.id],
    references: [userSettings.userId],
  }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
  generatedScripts: many(generatedScripts),
}));

export const generatedScriptsRelations = relations(
  generatedScripts,
  ({ one }) => ({
    project: one(projects, {
      fields: [generatedScripts.projectId],
      references: [projects.id],
    }),
    owner: one(users, {
      fields: [generatedScripts.userId],
      references: [users.id],
    }),
  }),
);

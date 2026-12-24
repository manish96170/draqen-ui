// Core adapters of the first release (F26 8.3, U12): the metadata set and `Notification`.
// The windowed `Issue` adapter joins in U15. Every other entity is server-first and has no adapter.
import { CustomFieldDef, FieldConfig, Branding, Prefs, Setting, Terminology } from './config.js';
import { Notification } from './notification.js';
import { Component, Group, Member, Milestone, Project, Team } from './org.js';
import { Cycle, Favorite, IssueType, Label, Release, Status, View, Workflow } from './work.js';

export const coreAdapters = Object.freeze([
  Team,
  Member,
  Group,
  Status,
  Workflow,
  IssueType,
  Label,
  Component,
  Project,
  Milestone,
  Cycle,
  Release,
  View,
  Favorite,
  CustomFieldDef,
  FieldConfig,
  Terminology,
  Branding,
  Setting,
  Prefs,
  Notification,
]);

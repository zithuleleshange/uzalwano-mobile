import {
  FamilyEvent,
  FamilyMember,
  FamilyRelationship,
} from '../models/types';
import { apiService } from './ApiService';

const ARCHIVE_FORMAT = 'uzalwano-family-data';
const ARCHIVE_VERSION = 1;

export interface FamilyDataArchive {
  format: typeof ARCHIVE_FORMAT;
  version: typeof ARCHIVE_VERSION;
  exportedAt: string;
  familyMembers: FamilyMember[];
  relationships: FamilyRelationship[];
  events: FamilyEvent[];
}

export interface FamilyDataImportResult {
  membersAdded: number;
  relationshipsAdded: number;
  eventsAdded: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || typeof value === 'string';
}

function requireId(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new Error(`Invalid ${label} in import file.`);
  }
  return value;
}

function normalizeArchiveMember(value: unknown): FamilyMember {
  if (
    !isRecord(value)
    || typeof value.firstName !== 'string'
    || typeof value.lastName !== 'string'
    || !optionalString(value.middleName)
    || !optionalString(value.identityNumber)
    || !optionalString(value.dateOfBirth)
    || !optionalString(value.birthCountry)
    || !optionalString(value.birthTown)
    || !optionalString(value.dateOfDeath)
    || !optionalString(value.biography)
    || !optionalString(value.photoUrl)
    || (value.gender != null && !['MALE', 'FEMALE', 'OTHER'].includes(String(value.gender)))
    || (value.isDeceased != null && typeof value.isDeceased !== 'boolean')
  ) {
    throw new Error('Invalid family member in import file.');
  }

  return {
    id: requireId(value.id, 'family member ID'),
    firstName: value.firstName,
    lastName: value.lastName,
    ...(typeof value.middleName === 'string' ? { middleName: value.middleName } : {}),
    ...(typeof value.identityNumber === 'string' ? { identityNumber: value.identityNumber } : {}),
    ...(typeof value.dateOfBirth === 'string' ? { dateOfBirth: value.dateOfBirth } : {}),
    ...(typeof value.birthCountry === 'string' ? { birthCountry: value.birthCountry } : {}),
    ...(typeof value.birthTown === 'string' ? { birthTown: value.birthTown } : {}),
    ...(typeof value.dateOfDeath === 'string' ? { dateOfDeath: value.dateOfDeath } : {}),
    ...(typeof value.biography === 'string' ? { biography: value.biography } : {}),
    ...(typeof value.photoUrl === 'string' ? { photoUrl: value.photoUrl } : {}),
    ...(value.gender === 'MALE' || value.gender === 'FEMALE' || value.gender === 'OTHER'
      ? { gender: value.gender }
      : {}),
    ...(typeof value.isDeceased === 'boolean' ? { isDeceased: value.isDeceased } : {}),
  };
}

function normalizeArchiveRelationship(value: unknown): FamilyRelationship {
  if (
    !isRecord(value)
    || typeof value.relationshipType !== 'string'
    || !optionalString(value.startDate)
    || !optionalString(value.endDate)
    || !optionalString(value.notes)
    || (value.isValidated != null && typeof value.isValidated !== 'boolean')
  ) {
    throw new Error('Invalid relationship in import file.');
  }

  return {
    ...(typeof value.id === 'number' ? { id: value.id } : {}),
    personId: requireId(value.personId, 'relationship person ID'),
    relatedPersonId: requireId(value.relatedPersonId, 'related person ID'),
    relationshipType: value.relationshipType,
    ...(typeof value.startDate === 'string' ? { startDate: value.startDate } : {}),
    ...(typeof value.endDate === 'string' ? { endDate: value.endDate } : {}),
    ...(typeof value.notes === 'string' ? { notes: value.notes } : {}),
    ...(typeof value.isValidated === 'boolean' ? { isValidated: value.isValidated } : {}),
  };
}

function normalizeArchiveEvent(value: unknown): FamilyEvent {
  if (
    !isRecord(value)
    || typeof value.eventType !== 'string'
    || !optionalString(value.eventDate)
    || !optionalString(value.eventLocation)
    || !optionalString(value.description)
    || !optionalString(value.eventDetails)
  ) {
    throw new Error('Invalid event in import file.');
  }

  return {
    ...(typeof value.id === 'number' ? { id: value.id } : {}),
    familyMemberId: requireId(value.familyMemberId, 'event family member ID'),
    eventType: value.eventType,
    ...(typeof value.eventDate === 'string' ? { eventDate: value.eventDate } : {}),
    ...(typeof value.eventLocation === 'string' ? { eventLocation: value.eventLocation } : {}),
    ...(typeof value.description === 'string' ? { description: value.description } : {}),
    ...(typeof value.eventDetails === 'string' ? { eventDetails: value.eventDetails } : {}),
  };
}

export function parseFamilyDataArchive(contents: string): FamilyDataArchive {
  let value: unknown;
  try {
    value = JSON.parse(contents);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  if (
    !isRecord(value)
    || value.format !== ARCHIVE_FORMAT
    || value.version !== ARCHIVE_VERSION
    || !Array.isArray(value.familyMembers)
    || !Array.isArray(value.relationships)
    || !Array.isArray(value.events)
  ) {
    throw new Error('This is not a supported Uzalwano family data export.');
  }

  const familyMembers = value.familyMembers.map(normalizeArchiveMember);
  const relationships = value.relationships.map(normalizeArchiveRelationship);
  const events = value.events.map(normalizeArchiveEvent);
  const memberIds = familyMembers.map(member => member.id!);
  if (new Set(memberIds).size !== memberIds.length) {
    throw new Error('Import file contains duplicate family member IDs.');
  }

  return {
    format: ARCHIVE_FORMAT,
    version: ARCHIVE_VERSION,
    exportedAt: typeof value.exportedAt === 'string' ? value.exportedAt : '',
    familyMembers,
    relationships,
    events,
  };
}

export async function createFamilyDataArchive(): Promise<FamilyDataArchive> {
  const [familyMembers, relationships, events] = await Promise.all([
    apiService.getFamilyMembers(),
    apiService.getFamilyRelationships(),
    apiService.getFamilyEvents(),
  ]);

  return {
    format: ARCHIVE_FORMAT,
    version: ARCHIVE_VERSION,
    exportedAt: new Date().toISOString(),
    familyMembers,
    relationships,
    events,
  };
}

function memberIdentity(member: FamilyMember): string | null {
  if (!member.dateOfBirth) return null;
  return [
    member.firstName,
    member.middleName ?? '',
    member.lastName,
    member.dateOfBirth,
  ].map(value => value.trim().toLocaleLowerCase()).join('|');
}

function sameIdentity(left: FamilyMember, right: FamilyMember): boolean {
  const normalized = (value: string | undefined) => value?.trim().toLocaleLowerCase() ?? '';
  return normalized(left.firstName) === normalized(right.firstName)
    && normalized(left.middleName) === normalized(right.middleName)
    && normalized(left.lastName) === normalized(right.lastName)
    && normalized(left.dateOfBirth) === normalized(right.dateOfBirth);
}

function relationshipKey(relationship: FamilyRelationship): string {
  return `${relationship.personId}|${relationship.relatedPersonId}|${relationship.relationshipType}`;
}

function eventKey(event: FamilyEvent): string {
  return [
    event.familyMemberId,
    event.eventType,
    event.eventDate ?? '',
    event.eventLocation ?? '',
    event.description ?? '',
    event.eventDetails ?? '',
  ].join('|');
}

export async function importFamilyDataArchive(
  archive: FamilyDataArchive
): Promise<FamilyDataImportResult> {
  const [existingMembers, existingRelationships, existingEvents] = await Promise.all([
    apiService.getFamilyMembers(),
    apiService.getFamilyRelationships(),
    apiService.getFamilyEvents(),
  ]);
  const existingById = new Map(
    existingMembers.flatMap(member => member.id === undefined ? [] : [[member.id, member] as const])
  );
  const idMap = new Map<number, number>();
  const claimedExisting = new Set<number>();
  const membersToCreate: FamilyMember[] = [];

  archive.familyMembers.forEach(source => {
    const sourceId = source.id!;
    const sameId = existingById.get(sourceId);
    if (sameId) {
      if (!sameIdentity(source, sameId)) {
        throw new Error(`Family member ID ${sourceId} conflicts with a different existing person.`);
      }
      idMap.set(sourceId, sourceId);
      claimedExisting.add(sourceId);
      return;
    }

    const identity = memberIdentity(source);
    const matching = identity
      ? existingMembers.filter(member => memberIdentity(member) === identity)
      : [];
    if (matching.length > 1) {
      throw new Error(`Could not safely match ${source.firstName} ${source.lastName} to existing data.`);
    }
    if (matching[0]?.id !== undefined) {
      if (claimedExisting.has(matching[0].id)) {
        throw new Error('Two imported members match the same existing person.');
      }
      idMap.set(sourceId, matching[0].id);
      claimedExisting.add(matching[0].id);
      return;
    }
    membersToCreate.push(source);
  });

  const currentIds = new Set(existingMembers.flatMap(member => member.id === undefined ? [] : [member.id]));
  const sourceIds = new Set(archive.familyMembers.map(member => member.id!));
  const validateReference = (id: number) => {
    if (!sourceIds.has(id) && !currentIds.has(id)) {
      throw new Error(`Import file references unknown family member ID ${id}.`);
    }
  };
  archive.relationships.forEach(relationship => {
    validateReference(relationship.personId);
    validateReference(relationship.relatedPersonId);
  });
  archive.events.forEach(event => validateReference(event.familyMemberId));

  let membersAdded = 0;
  let relationshipsAdded = 0;
  let eventsAdded = 0;
  try {
    for (const source of membersToCreate) {
      const created = await apiService.createFamilyMember({
        firstName: source.firstName,
        lastName: source.lastName,
        ...(source.middleName ? { middleName: source.middleName } : {}),
        ...(source.identityNumber ? { identityNumber: source.identityNumber } : {}),
        ...(source.dateOfBirth ? { dateOfBirth: source.dateOfBirth } : {}),
        ...(source.birthCountry ? { birthCountry: source.birthCountry } : {}),
        ...(source.birthTown ? { birthTown: source.birthTown } : {}),
        ...(source.dateOfDeath ? { dateOfDeath: source.dateOfDeath } : {}),
        ...(source.gender ? { gender: source.gender } : {}),
        ...(source.isDeceased !== undefined ? { isDeceased: source.isDeceased } : {}),
        ...(source.biography ? { biography: source.biography } : {}),
        ...(source.photoUrl ? { photoUrl: source.photoUrl } : {}),
      });
      if (source.id === undefined || created.id === undefined) {
        throw new Error('The server did not return an ID for an imported family member.');
      }
      idMap.set(source.id, created.id);
      membersAdded += 1;
    }

    const existingRelationshipKeys = new Set(existingRelationships.map(relationshipKey));
    for (const source of archive.relationships) {
      const personId = idMap.get(source.personId) ?? source.personId;
      const relatedPersonId = idMap.get(source.relatedPersonId) ?? source.relatedPersonId;
      const mapped = { ...source, personId, relatedPersonId };
      if (existingRelationshipKeys.has(relationshipKey(mapped))) continue;
      await apiService.createRelationship({
        personId,
        relatedPersonId,
        relationshipType: source.relationshipType,
        ...(source.startDate ? { startDate: source.startDate } : {}),
        ...(source.endDate ? { endDate: source.endDate } : {}),
        ...(source.isValidated !== undefined ? { isValidated: source.isValidated } : {}),
        ...(source.notes ? { notes: source.notes } : {}),
      });
      existingRelationshipKeys.add(relationshipKey(mapped));
      relationshipsAdded += 1;
    }

    const existingEventKeys = new Set(existingEvents.map(eventKey));
    for (const source of archive.events) {
      const familyMemberId = idMap.get(source.familyMemberId) ?? source.familyMemberId;
      const mapped = { ...source, familyMemberId };
      if (existingEventKeys.has(eventKey(mapped))) continue;
      await apiService.createEvent({
        familyMemberId,
        eventType: source.eventType,
        ...(source.eventDate ? { eventDate: source.eventDate } : {}),
        ...(source.eventLocation ? { eventLocation: source.eventLocation } : {}),
        ...(source.description ? { description: source.description } : {}),
        ...(source.eventDetails ? { eventDetails: source.eventDetails } : {}),
      });
      existingEventKeys.add(eventKey(mapped));
      eventsAdded += 1;
    }
  } catch (error) {
    console.error('Partial family data import failure:', error);
    const progress = `${membersAdded} members, ${relationshipsAdded} relationships, and ${eventsAdded} events were added before the import stopped.`;
    throw new Error(`${progress} Review the data before retrying.`);
  }

  return { membersAdded, relationshipsAdded, eventsAdded };
}

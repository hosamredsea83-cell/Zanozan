import { useEffect, useState } from 'react';
import type { AppUser } from '../types/auth';
import type {
  AboutZanozaProfile,
  AssetCatalogScope,
  CityRecord,
  CostCatalogBaseCategory,
  CostCatalogCategoryOption,
  CostCatalogRefItem,
  CostCatalogRefScope,
  CountryRecord,
  EquipmentUnitKindItem,
  InclusionCatalogItem,
  InclusionKind,
  ManufacturerModelRecord,
  ManufacturerRecord,
  MasterDocumentRefItem,
  MasterGroupScope,
  MeetingPointRecord,
  PartnerCategoryScope,
  PartnerOnboardingDocDef,
  PartnerOnboardingFieldDef,
  PartnerRoleTypeDefinition,
  SpecGroupRecord
} from '../types/masterReference';
import { getInclusionKindMeta } from '../types/masterReference';
import {
  buildInitialAboutZanozaProfile,
  buildInitialMasterDocumentsCatalog,
  loadAboutZanozaFromDb,
  migrateAboutProfileToSanoSa,
  loadCitiesRefFromDb,
  loadCostCatalogCategoriesFromDb,
  loadCostCatalogRefFromDb,
  loadCountriesRefFromDb,
  loadEquipmentUnitKindsFromDb,
  loadInclusionsCatalogFromDb,
  loadManufacturerModelsFromDb,
  loadManufacturersFromDb,
  loadMasterDocumentsCatalogFromDb,
  loadMeetingPointsRefFromDb,
  loadPartnerRoleTypesFromDb,
  loadSpecGroupsFromDb,
  resetAboutZanozaDb,
  resetAndReseedInclusionsCatalogDb,
  resetAndReseedSpecGroupsDb,
  resetCitiesRefDb,
  resetCostCatalogCategoriesDb,
  resetCostCatalogRefDb,
  resetCountriesRefDb,
  resetEquipmentUnitKindsDb,
  resetManufacturerModelsDb,
  resetManufacturersDb,
  resetMasterDocumentsCatalogDb,
  resetMeetingPointsRefDb,
  resetPartnerRoleTypesDb,
  saveAboutZanozaToDb,
  saveCitiesRefToDb,
  saveCostCatalogCategoriesToDb,
  saveCostCatalogRefToDb,
  saveCountriesRefToDb,
  saveEquipmentUnitKindsToDb,
  saveInclusionsCatalogToDb,
  saveManufacturerModelsToDb,
  saveManufacturersToDb,
  saveMasterDocumentsCatalogToDb,
  saveMeetingPointsRefToDb,
  savePartnerRoleTypesToDb,
  saveSpecGroupsToDb
} from '../db/localMasterReferenceDb';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';
import {
  buildCreateAuditTrail,
  buildUpdateAuditTrail,
  type LogAuditEventInput
} from './useAuditLogStore';

export function toggleCategoryLinkOnArrays(
  linkedIds: string[] | undefined,
  excludedIds: string[] | undefined,
  categoryId: string,
  mode: 'link' | 'exclude' | 'clear'
): { linkedCategoryIds: string[]; excludedCategoryIds: string[] } {
  const nextLinked = new Set(linkedIds ?? []);
  const nextExcluded = new Set(excludedIds ?? []);

  if (mode === 'link') {
    nextExcluded.delete(categoryId);
    nextLinked.add(categoryId);
  } else if (mode === 'exclude') {
    nextLinked.delete(categoryId);
    nextExcluded.add(categoryId);
  } else {
    nextLinked.delete(categoryId);
    nextExcluded.delete(categoryId);
  }

  return {
    linkedCategoryIds: Array.from(nextLinked),
    excludedCategoryIds: Array.from(nextExcluded)
  };
}

export function useMasterReferenceStore(
  currentUser: AppUser,
  onAuditLog: (input: LogAuditEventInput) => void
) {
  const [specGroups, setSpecGroups] = useState<SpecGroupRecord[]>([]);
  const [inclusionsCatalog, setInclusionsCatalog] = useState<InclusionCatalogItem[]>([]);
  const [equipmentUnitKinds, setEquipmentUnitKinds] = useState<EquipmentUnitKindItem[]>([]);
  const [manufacturers, setManufacturers] = useState<ManufacturerRecord[]>([]);
  const [manufacturerModels, setManufacturerModels] = useState<ManufacturerModelRecord[]>([]);
  const [countriesRef, setCountriesRef] = useState<CountryRecord[]>([]);
  const [citiesRef, setCitiesRef] = useState<CityRecord[]>([]);
  const [meetingPointsRef, setMeetingPointsRef] = useState<MeetingPointRecord[]>([]);
  const [costCatalogRef, setCostCatalogRef] = useState<CostCatalogRefItem[]>([]);
  const [costCatalogCategories, setCostCatalogCategories] = useState<CostCatalogCategoryOption[]>([]);
  const [partnerRoleTypes, setPartnerRoleTypes] = useState<PartnerRoleTypeDefinition[]>([]);
  const [masterDocumentsCatalog, setMasterDocumentsCatalog] = useState<MasterDocumentRefItem[]>(
    () => buildInitialMasterDocumentsCatalog()
  );
  const [aboutZanoza, setAboutZanoza] = useState<AboutZanozaProfile>(() =>
    buildInitialAboutZanozaProfile()
  );
  const [hasLoadedMasterRef, setHasLoadedMasterRef] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadSpecGroupsFromDb(),
      loadInclusionsCatalogFromDb(),
      loadEquipmentUnitKindsFromDb(),
      loadManufacturersFromDb(),
      loadManufacturerModelsFromDb(),
      loadCountriesRefFromDb(),
      loadCitiesRefFromDb(),
      loadMeetingPointsRefFromDb(),
      loadCostCatalogRefFromDb(),
      loadCostCatalogCategoriesFromDb(),
      loadPartnerRoleTypesFromDb(),
      fetchDomainStore<PartnerRoleTypeDefinition[]>('partner_role_types').catch(() => null),
      loadMasterDocumentsCatalogFromDb(),
      fetchDomainStore<MasterDocumentRefItem[]>('master_documents_catalog').catch(() => null),
      loadAboutZanozaFromDb(),
      fetchDomainStore<AboutZanozaProfile>('about_zanoza').catch(() => null),
      fetchDomainStore<Record<string, unknown>>('master_reference').catch(() => null)
    ])
      .then(
        ([
          groups,
          inclusions,
          unitKinds,
          mfgs,
          mdls,
          cnts,
          cts,
          mps,
          costCats,
          costCatOpts,
          localPartnerRoles,
          srvPartnerRoles,
          localMasterDocs,
          srvMasterDocs,
          localAbout,
          srvAbout,
          srvMasterRef
        ]) => {
          if (!active) return;
          const pickList = <T,>(localList: T[], key: string): T[] => {
            const srvArr = srvMasterRef && Array.isArray(srvMasterRef[key]) ? (srvMasterRef[key] as T[]) : [];
            return localList.length > 0 ? localList : srvArr;
          };
          setSpecGroups(pickList(groups, 'specGroups'));
          setInclusionsCatalog(pickList(inclusions, 'inclusionsCatalog'));
          setEquipmentUnitKinds(pickList(unitKinds, 'equipmentUnitKinds'));
          setManufacturers(pickList(mfgs, 'manufacturers'));
          setManufacturerModels(pickList(mdls, 'manufacturerModels'));
          setCountriesRef(pickList(cnts, 'countriesRef'));
          setCitiesRef(pickList(cts, 'citiesRef'));
          setMeetingPointsRef(pickList(mps, 'meetingPointsRef'));
          setCostCatalogRef(pickList(costCats, 'costCatalogRef'));
          setCostCatalogCategories(pickList(costCatOpts, 'costCatalogCategories'));
          const resolvedPartnerRoles =
            Array.isArray(srvPartnerRoles) && srvPartnerRoles.length > 0
              ? srvPartnerRoles
              : localPartnerRoles;
          setPartnerRoleTypes(
            [...resolvedPartnerRoles].sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
          );
          const resolvedMasterDocs =
            Array.isArray(srvMasterDocs) && srvMasterDocs.length > 0
              ? srvMasterDocs
              : localMasterDocs;
          setMasterDocumentsCatalog(
            [...resolvedMasterDocs].sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
          );
          const rawAbout =
            srvAbout && typeof srvAbout === 'object' && srvAbout.id ? srvAbout : localAbout;
          const resolvedAbout = migrateAboutProfileToSanoSa(rawAbout);
          setAboutZanoza(resolvedAbout);
          setHasLoadedMasterRef(true);
        }
      )
      .catch((err) => {
        console.error('Failed loading unified master reference catalogs:', err);
        if (active) setHasLoadedMasterRef(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveSpecGroupsToDb(specGroups);
  }, [specGroups, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveInclusionsCatalogToDb(inclusionsCatalog);
  }, [inclusionsCatalog, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveEquipmentUnitKindsToDb(equipmentUnitKinds);
  }, [equipmentUnitKinds, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveManufacturersToDb(manufacturers);
  }, [manufacturers, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveManufacturerModelsToDb(manufacturerModels);
  }, [manufacturerModels, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveCountriesRefToDb(countriesRef);
  }, [countriesRef, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveCitiesRefToDb(citiesRef);
  }, [citiesRef, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveMeetingPointsRefToDb(meetingPointsRef);
  }, [meetingPointsRef, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveCostCatalogRefToDb(costCatalogRef);
  }, [costCatalogRef, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveCostCatalogCategoriesToDb(costCatalogCategories);
  }, [costCatalogCategories, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void savePartnerRoleTypesToDb(partnerRoleTypes);
    void saveDomainStore('partner_role_types', partnerRoleTypes);
  }, [partnerRoleTypes, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveMasterDocumentsCatalogToDb(masterDocumentsCatalog);
    void saveDomainStore('master_documents_catalog', masterDocumentsCatalog);
  }, [masterDocumentsCatalog, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveAboutZanozaToDb(aboutZanoza);
    void saveDomainStore('about_zanoza', aboutZanoza);
  }, [aboutZanoza, hasLoadedMasterRef]);

  useEffect(() => {
    if (!hasLoadedMasterRef) return;
    void saveDomainStore('master_reference', {
      specGroups,
      inclusionsCatalog,
      equipmentUnitKinds,
      manufacturers,
      manufacturerModels,
      countriesRef,
      citiesRef,
      meetingPointsRef,
      costCatalogRef,
      costCatalogCategories,
      updatedAt: new Date().toISOString()
    });
  }, [
    hasLoadedMasterRef,
    specGroups,
    inclusionsCatalog,
    equipmentUnitKinds,
    manufacturers,
    manufacturerModels,
    countriesRef,
    citiesRef,
    meetingPointsRef,
    costCatalogRef,
    costCatalogCategories
  ]);

  const createSpecGroup = (input: {
    name: string;
    scope: MasterGroupScope;
    description?: string;
    linkedCategoryIds?: string[];
    linkedUnitKindIds?: string[];
  }): SpecGroupRecord => {
    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: SpecGroupRecord = {
      id: `grp-${Date.now().toString(36)}`,
      name: input.name.trim(),
      scope: input.scope,
      description: input.description?.trim() || '',
      order: specGroups.length + 1,
      isActive: true,
      linkedCategoryIds: input.linkedCategoryIds ?? [],
      excludedCategoryIds: [],
      linkedUnitKindIds: input.linkedUnitKindIds ?? [],
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setSpecGroups((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'activity',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} مجموعة مواصفات «${created.name}» في المرجع الموحد`
    });
    return created;
  };

  const updateSpecGroup = (id: string, patch: Partial<SpecGroupRecord>) => {
    const existing = specGroups.find((g) => g.id === id);
    if (!existing) return;
    const nowIso = new Date().toISOString();
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: SpecGroupRecord = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: nowIso,
      ...audit
    };
    setSpecGroups((prev) => prev.map((g) => (g.id === id ? updated : g)));
    onAuditLog({
      actor: currentUser,
      action: 'update',
      domain: 'activity',
      entityId: updated.id,
      entityName: updated.name,
      summary: `عدّل ${currentUser.name} مجموعة المواصفات «${updated.name}» في المرجع الموحد`
    });
  };

  const deleteSpecGroup = (id: string) => {
    const target = specGroups.find((g) => g.id === id);
    setSpecGroups((prev) => prev.filter((g) => g.id !== id));
    if (target) {
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'activity',
        entityId: target.id,
        entityName: target.name,
        summary: `حذف ${currentUser.name} مجموعة المواصفات «${target.name}» من المرجع الموحد`
      });
    }
  };

  const createInclusionItem = (input: {
    label: string;
    kind: InclusionKind;
    linkedCategoryIds?: string[];
  }): InclusionCatalogItem => {
    const trimmed = input.label.trim();
    const existingSame = inclusionsCatalog.find(
      (i) => i.kind === input.kind && i.label.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existingSame) {
      const mergedLinks = Array.from(
        new Set([...(existingSame.linkedCategoryIds || []), ...(input.linkedCategoryIds || [])])
      );
      const updatedExisting: InclusionCatalogItem = {
        ...existingSame,
        linkedCategoryIds: mergedLinks,
        excludedCategoryIds: (existingSame.excludedCategoryIds || []).filter(
          (id) => !(input.linkedCategoryIds || []).includes(id)
        ),
        updatedAt: new Date().toISOString()
      };
      setInclusionsCatalog((prev) =>
        prev.map((i) => (i.id === existingSame.id ? updatedExisting : i))
      );
      return updatedExisting;
    }

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const kindMeta = getInclusionKindMeta(input.kind);
    const created: InclusionCatalogItem = {
      id: `${kindMeta.idPrefix}-${Date.now().toString(36)}`,
      kind: input.kind,
      label: trimmed,
      isActive: true,
      linkedCategoryIds: input.linkedCategoryIds ?? [],
      excludedCategoryIds: [],
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setInclusionsCatalog((prev) => [created, ...prev]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'activity',
      entityId: created.id,
      entityName: created.label,
      summary: `أضاف ${currentUser.name} بند (${kindMeta.shortLabelAr}) «${created.label}» إلى المرجع الموحد`
    });
    return created;
  };

  const updateInclusionItem = (id: string, patch: Partial<InclusionCatalogItem>) => {
    const existing = inclusionsCatalog.find((i) => i.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: InclusionCatalogItem = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    const kindMeta = getInclusionKindMeta(updated.kind);
    setInclusionsCatalog((prev) => prev.map((i) => (i.id === id ? updated : i)));
    onAuditLog({
      actor: currentUser,
      action: 'update',
      domain: 'activity',
      entityId: updated.id,
      entityName: updated.label,
      summary: `عدّل ${currentUser.name} بند (${kindMeta.shortLabelAr}) «${updated.label}»`
    });
  };

  const deleteInclusionItem = (id: string) => {
    const target = inclusionsCatalog.find((i) => i.id === id);
    setInclusionsCatalog((prev) => prev.filter((i) => i.id !== id));
    if (target) {
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'activity',
        entityId: target.id,
        entityName: target.label,
        summary: `حذف ${currentUser.name} بند «${target.label}» من المرجع الموحد`
      });
    }
  };

  // ============================================================================
  // Equipment Unit Kinds CRUD
  // ============================================================================
  const createEquipmentUnitKind = (input: {
    name: string;
    domainScope?: AssetCatalogScope;
    defaultCategoryId?: string;
    defaultTypeId?: string;
    linkedCategoryIds?: string[];
    description?: string;
  }): EquipmentUnitKindItem => {
    const trimmed = input.name.trim();
    const existing = equipmentUnitKinds.find(
      (u) => u.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      if (input.linkedCategoryIds && input.linkedCategoryIds.length > 0) {
        const merged = Array.from(
          new Set([...(existing.linkedCategoryIds ?? []), ...input.linkedCategoryIds])
        );
        const updatedExisting: EquipmentUnitKindItem = {
          ...existing,
          linkedCategoryIds: merged,
          excludedCategoryIds: (existing.excludedCategoryIds ?? []).filter(
            (id) => !input.linkedCategoryIds!.includes(id)
          ),
          updatedAt: new Date().toISOString()
        };
        setEquipmentUnitKinds((prev) => prev.map((u) => (u.id === existing.id ? updatedExisting : u)));
        return updatedExisting;
      }
      return existing;
    }

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: EquipmentUnitKindItem = {
      id: `uk-${Date.now().toString(36)}`,
      name: trimmed,
      domainScope: input.domainScope ?? 'equipment',
      defaultCategoryId: input.defaultCategoryId,
      defaultTypeId: input.defaultTypeId,
      linkedCategoryIds:
        input.linkedCategoryIds ?? (input.defaultCategoryId ? [input.defaultCategoryId] : []),
      excludedCategoryIds: [],
      description: input.description?.trim() || '',
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setEquipmentUnitKinds((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'equipment',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} نوع وحدة «${created.name}» إلى المرجع الموحد`
    });
    return created;
  };

  const updateEquipmentUnitKind = (id: string, patch: Partial<EquipmentUnitKindItem>) => {
    const existing = equipmentUnitKinds.find((u) => u.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: EquipmentUnitKindItem = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setEquipmentUnitKinds((prev) => prev.map((u) => (u.id === id ? updated : u)));
  };

  const deleteEquipmentUnitKind = (id: string) => {
    const target = equipmentUnitKinds.find((u) => u.id === id);
    setEquipmentUnitKinds((prev) => prev.filter((u) => u.id !== id));
    setManufacturers((prev) =>
      prev.map((m) =>
        m.linkedUnitKindIds?.includes(id)
          ? {
              ...m,
              linkedUnitKindIds: m.linkedUnitKindIds.filter((kId) => kId !== id),
              updatedAt: new Date().toISOString()
            }
          : m
      )
    );
    setSpecGroups((prev) =>
      prev.map((g) =>
        g.linkedUnitKindIds?.includes(id)
          ? {
              ...g,
              linkedUnitKindIds: g.linkedUnitKindIds.filter((kId) => kId !== id),
              updatedAt: new Date().toISOString()
            }
          : g
      )
    );
    if (target) {
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'equipment',
        entityId: target.id,
        entityName: target.name,
        summary: `حذف ${currentUser.name} نوع الوحدة «${target.name}» من المرجع الموحد`
      });
    }
  };

  // ============================================================================
  // Manufacturers & Models CRUD
  // ============================================================================
  const createManufacturer = (input: {
    name: string;
    applicableTo?: AssetCatalogScope;
    linkedUnitKindIds?: string[];
  }): ManufacturerRecord => {
    const trimmed = input.name.trim();
    const incomingKindIds = Array.from(new Set(input.linkedUnitKindIds ?? []));
    const existing = manufacturers.find(
      (m) => m.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      const existingKindIds = existing.linkedUnitKindIds ?? [];
      const mergedKindIds = Array.from(new Set([...existingKindIds, ...incomingKindIds]));
      const needsKindMerge = mergedKindIds.length !== existingKindIds.length;
      const needsScopePromote =
        Boolean(input.applicableTo) &&
        existing.applicableTo !== 'both' &&
        existing.applicableTo !== input.applicableTo;

      if (needsKindMerge || needsScopePromote) {
        const promoted: ManufacturerRecord = {
          ...existing,
          applicableTo: needsScopePromote ? 'both' : existing.applicableTo,
          linkedUnitKindIds: mergedKindIds,
          updatedAt: new Date().toISOString()
        };
        setManufacturers((prev) => prev.map((m) => (m.id === existing.id ? promoted : m)));
        return promoted;
      }
      return existing;
    }

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: ManufacturerRecord = {
      id: `mfg-${Date.now().toString(36)}`,
      name: trimmed,
      applicableTo: input.applicableTo ?? 'both',
      linkedUnitKindIds: incomingKindIds,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setManufacturers((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'equipment',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} الشركة المصنعة «${created.name}» إلى المرجع الموحد`
    });
    return created;
  };

  const updateManufacturer = (id: string, patch: Partial<ManufacturerRecord>) => {
    const existing = manufacturers.find((m) => m.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: ManufacturerRecord = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setManufacturers((prev) => prev.map((m) => (m.id === id ? updated : m)));
  };

  const deleteManufacturer = (id: string) => {
    const target = manufacturers.find((m) => m.id === id);
    setManufacturers((prev) => prev.filter((m) => m.id !== id));
    setManufacturerModels((prev) => prev.filter((mdl) => mdl.manufacturerId !== id));
    if (target) {
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'equipment',
        entityId: target.id,
        entityName: target.name,
        summary: `حذف ${currentUser.name} الشركة المصنعة «${target.name}» وموديلاتها من المرجع الموحد`
      });
    }
  };

  const createManufacturerModel = (input: {
    manufacturerId: string;
    name: string;
    applicableTo?: AssetCatalogScope;
    unitKindId?: string;
  }): ManufacturerModelRecord => {
    const trimmed = input.name.trim();
    const existing = manufacturerModels.find(
      (mdl) =>
        mdl.manufacturerId === input.manufacturerId &&
        mdl.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const parentMfg = manufacturers.find((m) => m.id === input.manufacturerId);
    const created: ManufacturerModelRecord = {
      id: `mdl-${Date.now().toString(36)}`,
      manufacturerId: input.manufacturerId,
      name: trimmed,
      applicableTo: input.applicableTo ?? parentMfg?.applicableTo ?? 'both',
      unitKindId: input.unitKindId,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setManufacturerModels((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'equipment',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} الموديل «${created.name}» (${parentMfg?.name || ''}) في المرجع الموحد`
    });
    return created;
  };

  const updateManufacturerModel = (id: string, patch: Partial<ManufacturerModelRecord>) => {
    const existing = manufacturerModels.find((mdl) => mdl.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: ManufacturerModelRecord = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setManufacturerModels((prev) => prev.map((mdl) => (mdl.id === id ? updated : mdl)));
  };

  const deleteManufacturerModel = (id: string) => {
    setManufacturerModels((prev) => prev.filter((mdl) => mdl.id !== id));
  };

  // ============================================================================
  // Geographic References: Country -> City -> Meeting Point
  // ============================================================================
  const createCountryRef = (input: { name: string; code?: string }): CountryRecord => {
    const trimmed = input.name.trim();
    const existing = countriesRef.find((c) => c.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (existing) return existing;

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: CountryRecord = {
      id: `cnt-${Date.now().toString(36)}`,
      name: trimmed,
      code: input.code?.trim(),
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setCountriesRef((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'activity',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} دولة «${created.name}» إلى مرجع البلاد بالمرجع الموحد`
    });
    return created;
  };

  const updateCountryRef = (id: string, patch: Partial<CountryRecord>) => {
    const existing = countriesRef.find((c) => c.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: CountryRecord = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setCountriesRef((prev) => prev.map((c) => (c.id === id ? updated : c)));
  };

  const deleteCountryRef = (id: string) => {
    const cityIds = new Set(citiesRef.filter((ct) => ct.countryId === id).map((ct) => ct.id));
    setCountriesRef((prev) => prev.filter((c) => c.id !== id));
    setCitiesRef((prev) => prev.filter((ct) => ct.countryId !== id));
    setMeetingPointsRef((prev) =>
      prev.filter((mp) => mp.countryId !== id && !cityIds.has(mp.cityId))
    );
  };

  const createCityRef = (input: { countryId: string; name: string }): CityRecord => {
    const trimmed = input.name.trim();
    const resolvedCountryId = input.countryId || countriesRef[0]?.id || 'cnt-eg';
    const existing = citiesRef.find(
      (ct) => ct.countryId === resolvedCountryId && ct.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: CityRecord = {
      id: `cty-${Date.now().toString(36)}`,
      countryId: resolvedCountryId,
      name: trimmed,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setCitiesRef((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'activity',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} مدينة «${created.name}» إلى المرجع الموحد`
    });
    return created;
  };

  const updateCityRef = (id: string, patch: Partial<CityRecord>) => {
    const existing = citiesRef.find((ct) => ct.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: CityRecord = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setCitiesRef((prev) => prev.map((ct) => (ct.id === id ? updated : ct)));
  };

  const deleteCityRef = (id: string) => {
    setCitiesRef((prev) => prev.filter((ct) => ct.id !== id));
    setMeetingPointsRef((prev) => prev.filter((mp) => mp.cityId !== id));
  };

  const createMeetingPointRef = (input: {
    countryId?: string;
    cityId: string;
    name: string;
    pointType?: 'meeting_point' | 'site' | 'both';
  }): MeetingPointRecord => {
    const trimmed = input.name.trim();
    const cityObj = citiesRef.find((ct) => ct.id === input.cityId) || citiesRef[0];
    const resolvedCityId = cityObj?.id || input.cityId || 'cty-hrg';
    const resolvedCountryId = input.countryId || cityObj?.countryId || countriesRef[0]?.id || 'cnt-eg';
    const existing = meetingPointsRef.find(
      (mp) => mp.cityId === resolvedCityId && mp.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: MeetingPointRecord = {
      id: `mp-${Date.now().toString(36)}`,
      countryId: resolvedCountryId,
      cityId: resolvedCityId,
      name: trimmed,
      pointType: input.pointType ?? 'both',
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setMeetingPointsRef((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'activity',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} نقطة التقاء «${created.name}» إلى المرجع الموحد`
    });
    return created;
  };

  const updateMeetingPointRef = (id: string, patch: Partial<MeetingPointRecord>) => {
    const existing = meetingPointsRef.find((mp) => mp.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: MeetingPointRecord = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setMeetingPointsRef((prev) => prev.map((mp) => (mp.id === id ? updated : mp)));
  };

  const deleteMeetingPointRef = (id: string) => {
    setMeetingPointsRef((prev) => prev.filter((mp) => mp.id !== id));
  };

  // ============================================================================
  // Operational Cost Reference Items & Partner Types (بنود صاحب النشاط وأنواع الشركاء)
  // ============================================================================
  const createCostCatalogCategory = (input: {
    scope: CostCatalogRefScope;
    label: string;
    baseCategory?: CostCatalogBaseCategory;
  }): CostCatalogCategoryOption => {
    const trimmed = input.label.trim();
    const existing = costCatalogCategories.find(
      (opt) => opt.scope === input.scope && opt.label.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: CostCatalogCategoryOption = {
      id: `ccat-${input.scope === 'internal' ? 'int' : 'ext'}-${Date.now().toString(36)}`,
      scope: input.scope,
      baseCategory:
        input.baseCategory ?? (input.scope === 'internal' ? 'other' : 'external_crew'),
      label: trimmed,
      isBuiltIn: false,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setCostCatalogCategories((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'finance',
      entityId: created.id,
      entityName: created.label,
      summary: `أضاف ${currentUser.name} تصنيفاً جديداً في قائمة ${
        created.scope === 'internal' ? 'بنود صاحب النشاط' : 'أنواع الشركاء'
      }: «${created.label}»`
    });
    return created;
  };

  const createCostCatalogRef = (input: {
    scope: CostCatalogRefScope;
    baseCategory: CostCatalogBaseCategory;
    categoryOptionId?: string;
    categoryLabel?: string;
    name: string;
    description?: string;
  }): CostCatalogRefItem => {
    const trimmed = input.name.trim();
    const existing = costCatalogRef.find(
      (c) => c.scope === input.scope && c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: CostCatalogRefItem = {
      id: `cc-${input.scope === 'internal' ? 'int' : 'ext'}-${Date.now().toString(36)}`,
      scope: input.scope,
      baseCategory: input.baseCategory,
      categoryOptionId: input.categoryOptionId,
      categoryLabel: input.categoryLabel,
      name: trimmed,
      description: input.description?.trim() || '',
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setCostCatalogRef((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'finance',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} ${
        created.scope === 'internal' ? 'بند تكلفة صاحب نشاط' : 'نوع شريك خارجي'
      } «${created.name}» إلى المرجع الموحد`
    });
    return created;
  };

  const updateCostCatalogRef = (id: string, patch: Partial<CostCatalogRefItem>) => {
    const existing = costCatalogRef.find((c) => c.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: CostCatalogRefItem = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setCostCatalogRef((prev) => prev.map((c) => (c.id === id ? updated : c)));
  };

  const deleteCostCatalogRef = (id: string) => {
    const target = costCatalogRef.find((c) => c.id === id);
    setCostCatalogRef((prev) => prev.filter((c) => c.id !== id));
    if (target) {
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'finance',
        entityId: target.id,
        entityName: target.name,
        summary: `حذف ${currentUser.name} بند «${target.name}» من مرجع التكاليف والشركاء`
      });
    }
  };

  const createPartnerRoleType = (input: {
    name: string;
    description: string;
    categoryScope: PartnerCategoryScope;
    authRoleKey:
      | 'subscriber_owner'
      | 'driver'
      | 'equipment_owner'
      | 'tour_guide'
      | 'delegate'
      | 'trip_coordinator'
      | 'bazaar_owner';
    personProfileRoles: PartnerRoleTypeDefinition['personProfileRoles'];
    requiresAssetCreation?: 'none' | 'vehicle' | 'equipment';
    onboardingFields?: PartnerOnboardingFieldDef[];
    requiredDocuments?: PartnerOnboardingDocDef[];
  }): PartnerRoleTypeDefinition => {
    const trimmed = input.name.trim();
    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const created: PartnerRoleTypeDefinition = {
      id: `prt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      code: `role_${Date.now().toString(36)}`,
      name: trimmed,
      description: input.description.trim(),
      categoryScope: input.categoryScope,
      authRoleKey: input.authRoleKey,
      personProfileRoles:
        input.personProfileRoles.length > 0 ? input.personProfileRoles : ['platform_member'],
      requiresAssetCreation: input.requiresAssetCreation ?? 'none',
      order: partnerRoleTypes.length + 1,
      isActive: true,
      onboardingFields: input.onboardingFields ?? [],
      requiredDocuments: input.requiredDocuments ?? [
        {
          id: `doc-${Date.now().toString(36)}`,
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'مستند توثيق الهوية الأساسية',
          required: true,
          requiresDocNumber: true
        }
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setPartnerRoleTypes((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'partner',
      entityId: created.id,
      entityName: created.name,
      summary: `أضاف ${currentUser.name} صفة شريك/مشترك جديدة «${created.name}» في المرجع الموحد`
    });
    return created;
  };

  const updatePartnerRoleType = (id: string, patch: Partial<PartnerRoleTypeDefinition>) => {
    const existing = partnerRoleTypes.find((r) => r.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: PartnerRoleTypeDefinition = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setPartnerRoleTypes((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const deletePartnerRoleType = (id: string) => {
    const target = partnerRoleTypes.find((r) => r.id === id);
    setPartnerRoleTypes((prev) => prev.filter((r) => r.id !== id));
    if (target) {
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'partner',
        entityId: target.id,
        entityName: target.name,
        summary: `حذف ${currentUser.name} صفة الشريك «${target.name}» من المرجع الموحد`
      });
    }
  };

  const createMasterDocumentRef = (input: {
    label: string;
    docType: PartnerOnboardingDocDef['docType'];
    dedupKey?: string;
    description?: string;
    defaultRequired?: boolean;
    requiresDocNumber?: boolean;
    requiresExpiryDate?: boolean;
  }): MasterDocumentRefItem => {
    const trimmed = input.label.trim();
    const nowIso = new Date().toISOString();
    const audit = buildCreateAuditTrail(currentUser);
    const dedupKey =
      (input.dedupKey || '').trim() ||
      `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const created: MasterDocumentRefItem = {
      id: `mdoc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      dedupKey,
      docType: input.docType,
      label: trimmed,
      description: input.description?.trim() || undefined,
      defaultRequired: input.defaultRequired ?? true,
      requiresDocNumber: input.requiresDocNumber ?? true,
      requiresExpiryDate: input.requiresExpiryDate ?? false,
      isActive: true,
      order: masterDocumentsCatalog.length + 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...audit
    };
    setMasterDocumentsCatalog((prev) => [...prev, created]);
    onAuditLog({
      actor: currentUser,
      action: 'create',
      domain: 'partner',
      entityId: created.id,
      entityName: created.label,
      summary: `أضاف ${currentUser.name} مستنداً مرجعياً جديداً «${created.label}» في إدارة المرجع`
    });
    return created;
  };

  const updateMasterDocumentRef = (id: string, patch: Partial<MasterDocumentRefItem>) => {
    const existing = masterDocumentsCatalog.find((d) => d.id === id);
    if (!existing) return;
    const audit = buildUpdateAuditTrail(currentUser, existing);
    const updated: MasterDocumentRefItem = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      ...audit
    };
    setMasterDocumentsCatalog((prev) => prev.map((d) => (d.id === id ? updated : d)));
  };

  const deleteMasterDocumentRef = (id: string) => {
    const target = masterDocumentsCatalog.find((d) => d.id === id);
    setMasterDocumentsCatalog((prev) => prev.filter((d) => d.id !== id));
    if (target) {
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'partner',
        entityId: target.id,
        entityName: target.label,
        summary: `حذف ${currentUser.name} المستند «${target.label}» من إدارة المرجع`
      });
    }
  };

  const updateAboutZanozaProfile = (patch: Partial<AboutZanozaProfile>) => {
    setAboutZanoza((prev) => {
      const audit = buildUpdateAuditTrail(currentUser, prev);
      return {
        ...prev,
        ...patch,
        id: prev.id || 'about-zanoza-main',
        updatedAt: new Date().toISOString(),
        ...audit
      };
    });
    onAuditLog({
      actor: currentUser,
      action: 'update',
      domain: 'activity',
      entityId: 'about-zanoza-main',
      entityName: 'من نحن — تعريف شركة SanoSa',
      summary: `حدّث ${currentUser.name} بيانات بند «من نحن» ومميزات المشتركين في إدارة المرجع`
    });
  };

  const resetAboutZanozaProfile = async () => {
    const reset = await resetAboutZanozaDb();
    setAboutZanoza(reset);
    return reset;
  };

  const resetGroupsAndInclusionsCatalogs = async () => {
    const [
      groups,
      inclusions,
      unitKinds,
      mfgs,
      mdls,
      cnts,
      cts,
      mps,
      costCats,
      costCatOpts,
      prtRoles,
      masterDocs,
      aboutDefault
    ] = await Promise.all([
      resetAndReseedSpecGroupsDb(),
      resetAndReseedInclusionsCatalogDb(),
      resetEquipmentUnitKindsDb(),
      resetManufacturersDb(),
      resetManufacturerModelsDb(),
      resetCountriesRefDb(),
      resetCitiesRefDb(),
      resetMeetingPointsRefDb(),
      resetCostCatalogRefDb(),
      resetCostCatalogCategoriesDb(),
      resetPartnerRoleTypesDb(),
      resetMasterDocumentsCatalogDb(),
      resetAboutZanozaDb()
    ]);
    setSpecGroups(groups);
    setInclusionsCatalog(inclusions);
    setEquipmentUnitKinds(unitKinds);
    setManufacturers(mfgs);
    setManufacturerModels(mdls);
    setCountriesRef(cnts);
    setCitiesRef(cts);
    setMeetingPointsRef(mps);
    setCostCatalogRef(costCats);
    setCostCatalogCategories(costCatOpts);
    setPartnerRoleTypes(prtRoles);
    setMasterDocumentsCatalog(masterDocs);
    setAboutZanoza(aboutDefault);
    onAuditLog({
      actor: currentUser,
      action: 'update',
      domain: 'activity',
      entityId: 'unified-master-reference',
      entityName: 'إدارة المرجع',
      summary: `أعاد ${currentUser.name} ضبط وتهيئة كافة جداول إدارة المرجع`
    });
  };

  return {
    specGroups,
    setSpecGroups,
    inclusionsCatalog,
    setInclusionsCatalog,
    equipmentUnitKinds,
    manufacturers,
    manufacturerModels,
    countriesRef,
    citiesRef,
    meetingPointsRef,
    costCatalogRef,
    costCatalogCategories,
    partnerRoleTypes,
    masterDocumentsCatalog,
    aboutZanoza,
    hasLoadedMasterRef,
    createSpecGroup,
    updateSpecGroup,
    deleteSpecGroup,
    createInclusionItem,
    updateInclusionItem,
    deleteInclusionItem,
    createEquipmentUnitKind,
    updateEquipmentUnitKind,
    deleteEquipmentUnitKind,
    createManufacturer,
    updateManufacturer,
    deleteManufacturer,
    createManufacturerModel,
    updateManufacturerModel,
    deleteManufacturerModel,
    createCountryRef,
    updateCountryRef,
    deleteCountryRef,
    createCityRef,
    updateCityRef,
    deleteCityRef,
    createMeetingPointRef,
    updateMeetingPointRef,
    deleteMeetingPointRef,
    createCostCatalogCategory,
    createCostCatalogRef,
    updateCostCatalogRef,
    deleteCostCatalogRef,
    createPartnerRoleType,
    updatePartnerRoleType,
    deletePartnerRoleType,
    createMasterDocumentRef,
    updateMasterDocumentRef,
    deleteMasterDocumentRef,
    updateAboutZanozaProfile,
    resetAboutZanozaProfile,
    resetGroupsAndInclusionsCatalogs
  };
}

/**
 * مجلد الشير المعزول (Isolated Shared Component & Page Reference Registry)
 * ----------------------------------------------------------------------
 * هذا المرجع معزول تماماً ولا يظهر للمشترك كصفحة أو قائمة مستقلة،
 * وإنما يُستدعى منه التصميم الموحد للبلوكات والصفحات المتكررة عبر التطبيق:
 * - بلوك استدعاء الصور والملفات من الجهاز والمكتبة (MediaUploadSection, StandardMediaUploader, DeviceFilePickerButton)
 * - صفحة ونموذج إضافة وتعديل معدة أو وسيلة نقل الموحد (SharedAssetForm / EquipmentForm)
 * - بلوك الملكية والشركاء ورسوم التشغيل الخارجي (SharedOwnershipSyncField)
 * - بلوك الموقع الجغرافي والسائق والتجهيزات لوسيلة النقل (SharedVehicleOperationalBlock)
 * - قوائم المرجع والجداول والفواتير (ReferenceSelectWithAdd, RegistryTableControls, InvoiceVoucherModal)
 */

export {
  SharedBilingualNameDescBlock,
  type SharedBilingualNameDescBlockProps
} from './SharedBilingualNameDescBlock';

export {
  SharedCostCalculationBlock,
  type SharedCostCalculationBlockProps
} from './SharedCostCalculationBlock';

export {
  MediaUploadSection,
  type Asset,
  type UploadableAsset
} from './MediaUploadSection';

export {
  StandardMediaUploader,
  type StandardMediaUploaderProps
} from './StandardMediaUploader';

export {
  DeviceFilePickerButton,
  type DeviceFilePickerButtonProps,
  type SelectedDeviceFile
} from './DeviceFilePickerButton';

export {
  SharedAssetForm,
  EquipmentForm,
  type SharedAssetFormProps,
  type EquipmentFormProps
} from './SharedAssetForm';

export {
  SharedOwnershipSyncField,
  EquipmentOwnershipSyncField,
  type SharedOwnershipSyncFieldProps,
  type EquipmentOwnershipSyncFieldProps
} from './SharedOwnershipSyncField';

export {
  SharedVehicleOperationalBlock,
  type SharedVehicleOperationalBlockProps
} from './SharedVehicleOperationalBlock';

export {
  buildInitialAssetDraft,
  resolveLogisticsCategoryFromDraft,
  mapAssetDraftToLogisticsVehicle,
  type MapAssetDraftToLogisticsVehicleParams
} from './sharedAssetMappers';

export {
  ReferenceSelectWithAdd,
  type ReferenceSelectOption
} from './ReferenceSelectWithAdd';

export {
  RegistryColumnFilterDropdown,
  RegistryFilterSummaryBar,
  RegistrySortIcon,
  useRegistryTableState,
  type RegistryFilterOption
} from './RegistryTableControls';

export { InvoiceVoucherModal } from './InvoiceVoucherModal';

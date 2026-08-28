/**
 * Le produit qu'on reconstitue : sa palette, sa police, ses briques, et la mise en
 * avant de composants choisis. Un écran importe depuis `'../../../src/erp'`.
 *
 *   theme.ts   ERP (palette MUI du front, Mulish), MOBILE (les techniciens), PORTAL (l'espace client)
 *   fonts.ts   le chargement de Mulish — importé pour son effet par `ErpScreen` et `PhoneScreen`
 *   ui/        les briques web : ErpScreen, Tabs, Button, Checkbox, Radio, Table, Panel, StatCard…
 *   mobile/    les briques de l'application : PhoneScreen, AppHeader, MobileCard, MapView, SignaturePad, QrCode…
 *   focus.tsx  Focused + Part : ne garder net que des composants choisis
 */
export * from './focus';
export * from './mobile';
export * from './theme';
export * from './ui';

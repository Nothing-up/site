// The Shipyard's tabs (16 November, Justin: "split the Shipyard page into two tabs — Ships and Software").
// One row, read by the ships page (Harbours) and the software page, so the two addresses cannot drift.

export interface ShipyardTab {
  key: 'ships' | 'software';
  label: string;
  href: string;
  title: string;
}

export const SHIPYARD_TABS: ShipyardTab[] = [
  {
    key: 'ships',
    label: 'Ships',
    href: '/shipyard',
    title: 'every ship of our fleet, from the towing tank to the trader: the ring it is built in and the lane it sails on',
  },
  {
    key: 'software',
    label: 'Software',
    href: '/shipyard/software',
    title: 'the capabilities the fleet needs, against where each backend provides support for them',
  },
];

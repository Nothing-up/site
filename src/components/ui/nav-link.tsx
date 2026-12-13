// A link the console's model can follow (ui-sdk beta.24, 10 December). The agent bridge (lib/consoleAgent.ts) lists
// ui-sdk components only, so a plain <a href> is invisible to it; a link rendered through ui-sdk's Button is listed with
// a `press` action and stays a real link: its href, a middle click and "open in a new tab" all work as before.
import * as React from 'react';
import { Button } from '@ui-sdk/react/button';

export type NavLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string };

export function NavLink({ href, children, ...rest }: NavLinkProps) {
  return <Button render={<a href={href} {...rest} />}>{children}</Button>;
}

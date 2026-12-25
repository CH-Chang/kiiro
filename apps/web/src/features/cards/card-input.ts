import type { Card, CardInput } from '@kiiro/core';

export const toInput = ({ id: _, userId: __, archived: ___, ...input }: Card): CardInput => input;

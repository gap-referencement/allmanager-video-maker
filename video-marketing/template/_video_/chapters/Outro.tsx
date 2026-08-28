import React from 'react';
import {Closing} from '../../../src/components';
import {CLOSING, ICONS, TAGLINE} from '../plan';

export const Outro: React.FC = () => <Closing icons={ICONS} tagline={TAGLINE} times={CLOSING} />;

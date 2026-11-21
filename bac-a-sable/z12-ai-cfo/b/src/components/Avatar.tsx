import React from 'react';
import { AgentStudioEntry } from '../utils/agentsConfig';
import { Portrait } from '../atelier/Portrait';

interface AvatarProps {
  agent: AgentStudioEntry;
  size?: number;
  status?: 'busy' | 'done' | undefined;
  key?: string | number;
}

// Portrait réel du spécialiste dans le cadre commun ; l'anneau porte le statut.
export default function Avatar({ agent, size = 24, status }: AvatarProps) {
  return <Portrait agentId={(agent as any)?.id || ''} taille={size}
    statut={status === 'busy' ? 'working' : status === 'done' ? 'done' : undefined} />;
}

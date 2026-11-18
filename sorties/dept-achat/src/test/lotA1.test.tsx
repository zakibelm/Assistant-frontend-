import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { NAVIGATION_ITEMS } from '../data/navigation';
import {
  CONVERSATION_STORAGE_KEY,
  formatTimeFrCA,
} from '../services/conversationStorage';
import { lotAOrchestratorTransport } from '../services/orchestratorTransport';
import type {
  OrchestratorRequestPayload,
  OrchestratorTransport,
} from '../types/procurement';

function setViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  });
  act(() => {
    window.dispatchEvent(new Event('resize'));
  });
}

describe('Dept achat — Lot A.1 Stabilisation et validation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setViewportWidth(1440);
  });

  it('1. permet la navigation entre les 10 pages métier avec états honnêtes', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = screen.getByRole('navigation', {
      name: /Menu principal Dept achat/i,
    });

    for (const item of NAVIGATION_ITEMS) {
      const btn = within(nav).getByRole('button', { name: item.label });
      await user.click(btn);
      if (item.id === 'orchestrator') {
        expect(
          screen.getByRole('heading', {
            name: /Assistant IA \/ Orchestrateur Dept achat/i,
          }),
        ).toBeInTheDocument();
      } else if (item.id === 'dashboard') {
        expect(
          screen.getByRole('heading', { name: /Tableau de bord/i }),
        ).toBeInTheDocument();
        expect(
          screen.getByText(/Chiffres calculés à partir du journal des écritures/i),
        ).toBeInTheDocument();
      } else {
        expect(
          screen.getByRole('heading', { name: item.label }),
        ).toBeInTheDocument();
        expect(
          screen.getByText(/Aucune donnée métier connectée dans le Lot A/i),
        ).toBeInTheDocument();
      }
    }
  });

  it('2. conserve la conversation lors du changement de page puis du retour sur l’orchestrateur', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText(
      /Saisir une demande pour l’orchestrateur Dept achat/i,
    );
    await user.type(input, 'Demande de devis pour 10 écrans 27 pouces');
    await user.click(
      screen.getByRole('button', { name: /Envoyer la demande/i }),
    );

    expect(
      await screen.findByText(/Demande de devis pour 10 écrans 27 pouces/i),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/L’orchestrateur IA serveur n’est pas encore connecté/i),
    ).toBeInTheDocument();

    const nav = screen.getByRole('navigation', {
      name: /Menu principal Dept achat/i,
    });
    await user.click(within(nav).getByRole('button', { name: 'Tableau de bord' }));
    expect(
      screen.getByRole('heading', { name: /Tableau de bord/i }),
    ).toBeInTheDocument();

    await user.click(
      within(nav).getByRole('button', { name: 'Assistant IA / Orchestrateur' }),
    );

    expect(
      screen.getByText(/Demande de devis pour 10 écrans 27 pouces/i),
    ).toBeInTheDocument();
  });

  it('3. restaure les conversations après rechargement, sépare par id et permet la suppression explicite', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const input = screen.getByLabelText(
      /Saisir une demande pour l’orchestrateur Dept achat/i,
    );
    await user.type(input, 'Premier fil persistant local');
    await user.click(
      screen.getByRole('button', { name: /Envoyer la demande/i }),
    );
    expect(
      await screen.findByText(/Premier fil persistant local/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Nouvelle conversation/i }),
    );
    await user.type(
      screen.getByLabelText(
        /Saisir une demande pour l’orchestrateur Dept achat/i,
      ),
      'Second fil distinct',
    );
    await user.click(
      screen.getByRole('button', { name: /Envoyer la demande/i }),
    );
    expect(
      (await screen.findAllByText(/Second fil distinct/i)).length,
    ).toBeGreaterThanOrEqual(1);

    const savedRaw = window.localStorage.getItem(CONVERSATION_STORAGE_KEY);
    expect(savedRaw).toBeTruthy();

    // Simulation d'un rechargement complet du navigateur
    unmount();
    render(<App />);

    expect(
      screen.getAllByText(/Second fil distinct/i).length,
    ).toBeGreaterThanOrEqual(1);
    const selector = screen.getByLabelText(/Conversations locales/i);
    expect(selector).toBeInTheDocument();

    const options = within(selector).getAllByRole('option');
    expect(options).toHaveLength(2);

    // Suppression explicite de l'historique local
    await user.click(
      screen.getByRole('button', { name: /Effacer l’historique local/i }),
    );
    expect(screen.queryByText(/Second fil distinct/i)).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Conversations locales/i),
    ).not.toBeInTheDocument();
  });

  it('4 & 5. ouvre/ferme les deux sidebars indépendamment et rend les panneaux fermés inertes au clavier', async () => {
    const user = userEvent.setup();
    render(<App />);

    const leftAside = document.getElementById('left-navigation-sidebar');
    const rightAside = document.getElementById('right-agents-sidebar');
    expect(leftAside).not.toBeNull();
    expect(rightAside).not.toBeNull();

    expect(leftAside).not.toHaveAttribute('inert');
    expect(rightAside).not.toHaveAttribute('inert');

    const banner = screen.getByRole('banner');
    const leftToggle = within(banner).getByRole('button', {
      name: /Réduire le menu principal/i,
    });
    const rightToggle = within(banner).getByRole('button', {
      name: /Agents IA/i,
    });

    await user.click(rightToggle);
    expect(rightAside).toHaveAttribute('inert');
    expect(rightAside).toHaveAttribute('aria-hidden', 'true');
    expect(leftAside).not.toHaveAttribute('inert');

    await user.click(leftToggle);
    expect(leftAside).toHaveAttribute('inert');
    expect(leftAside).toHaveAttribute('aria-hidden', 'true');

    // Réouverture et fermeture avec retour du focus sur mobile
    setViewportWidth(390);
    const openRightMobile = within(screen.getByRole('banner')).getByRole(
      'button',
      { name: /Agents IA/i },
    );
    await user.click(openRightMobile);
    const mobileDialog = await screen.findByRole('dialog', {
      name: /Sélection des agents IA/i,
    });
    const closeMobileBtn = within(mobileDialog).getByRole('button', {
      name: /Fermer le volet des agents IA/i,
    });
    await user.click(closeMobileBtn);
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /Sélection des agents IA/i }),
      ).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(openRightMobile).toHaveFocus();
    });
  });

  it('6. conserve la sélection des agents après fermeture et réouverture du volet droit', async () => {
    const user = userEvent.setup();
    render(<App />);

    const rightAside = document.getElementById('right-agents-sidebar')!;
    const analyseCheckbox = within(rightAside).getByRole('checkbox', {
      name: /Agent Analyse/i,
    });
    expect(analyseCheckbox).not.toBeChecked();

    await user.click(analyseCheckbox);
    expect(analyseCheckbox).toBeChecked();

    const banner = screen.getByRole('banner');
    const rightToggle = within(banner).getByRole('button', {
      name: /Agents IA/i,
    });
    expect(rightToggle).toHaveTextContent('(4/9)');

    await user.click(rightToggle);
    expect(rightAside).toHaveAttribute('inert');

    await user.click(
      within(screen.getByRole('banner')).getByRole('button', {
        name: /Agents IA/i,
      }),
    );
    expect(
      within(rightAside).getByRole('checkbox', { name: /Agent Analyse/i }),
    ).toBeChecked();
  });

  it('7. exclut les agents décochés du contrat frontend de sélection envoyé à l’orchestrateur', async () => {
    const user = userEvent.setup();
    const capturedPayloads: OrchestratorRequestPayload[] = [];
    const spyTransport: OrchestratorTransport = {
      mode: 'unconnected',
      submitRequest: vi.fn(async (payload: OrchestratorRequestPayload) => {
        capturedPayloads.push(payload);
        return lotAOrchestratorTransport.submitRequest(payload);
      }),
    };

    render(<App transport={spyTransport} />);

    const rightAside = document.getElementById('right-agents-sidebar')!;
    const reachCheckbox = within(rightAside).getByRole('checkbox', {
      name: /Agent Reach/i,
    });
    expect(reachCheckbox).toBeChecked();
    await user.click(reachCheckbox);
    expect(reachCheckbox).not.toBeChecked();

    await user.type(
      screen.getByLabelText(
        /Saisir une demande pour l’orchestrateur Dept achat/i,
      ),
      'Test sélection contrat agents',
    );
    await user.click(
      screen.getByRole('button', { name: /Envoyer la demande/i }),
    );

    await waitFor(() => expect(capturedPayloads).toHaveLength(1));
    expect(capturedPayloads[0].eligibleAgentIds).not.toContain('reach');
    expect(capturedPayloads[0].excludedAgentIds).toContain('reach');
    expect(capturedPayloads[0].eligibleAgentIds).toEqual([
      'rag_documents',
      'comparateur',
    ]);
  });

  it('8. ne produit jamais de fausse réponse IA ni de statut En cours / Terminé factice', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Aucun agent ne doit afficher "En cours" ou "Terminé"
    const rightAside = document.getElementById('right-agents-sidebar')!;
    expect(within(rightAside).queryByText(/^En cours$/i)).not.toBeInTheDocument();
    expect(within(rightAside).queryByText(/^Terminé$/i)).not.toBeInTheDocument();
    expect(within(rightAside).getAllByText('Non connecté').length).toBeGreaterThan(0);

    await user.type(
      screen.getByLabelText(
        /Saisir une demande pour l’orchestrateur Dept achat/i,
      ),
      'Recommande un fournisseur',
    );
    await user.click(
      screen.getByRole('button', { name: /Envoyer la demande/i }),
    );

    expect(
      await screen.findByText(
        /Votre demande est enregistrée localement dans ce navigateur\. L’orchestrateur IA serveur n’est pas encore connecté\./i,
      ),
    ).toBeInTheDocument();
  });

  it('9. gère proprement les états d’erreur de saisie et d’indisponibilité backend', async () => {
    const user = userEvent.setup();
    const failingTransport: OrchestratorTransport = {
      mode: 'unconnected',
      submitRequest: vi.fn(async () => {
        throw new Error('Network unreachable');
      }),
    };

    render(<App transport={failingTransport} />);

    // Erreur sur envoi vide
    await user.click(
      screen.getByRole('button', { name: /Envoyer la demande/i }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Veuillez saisir une demande avant d’envoyer un message\./i,
    );

    // Erreur / indisponibilité transport
    await user.type(
      screen.getByLabelText(
        /Saisir une demande pour l’orchestrateur Dept achat/i,
      ),
      'Test indisponibilité serveur',
    );
    await user.click(
      screen.getByRole('button', { name: /Envoyer la demande/i }),
    );

    expect(
      await screen.findByText(
        /Impossible de contacter le service orchestrateur\. Aucun agent n’a été exécuté\./i,
      ),
    ).toBeInTheDocument();
  });

  it('utilise le formatage temporel fr-CA sans erreur', () => {
    const formatted = formatTimeFrCA('2026-11-17T15:30:00.000Z');
    expect(formatted.length).toBeGreaterThan(0);
  });
});

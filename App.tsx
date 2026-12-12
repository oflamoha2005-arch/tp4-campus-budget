import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Categorie = 'Cours' | 'Transport' | 'Vie';
type Filtre = 'toutes' | 'attente';

type Depense = {
  id: number;
  libelle: string;
  montant: number;
  categorie: Categorie;
  validee: boolean;
};

const BUDGET_DEPART = 200;
const CATEGORIES: Categorie[] = ['Cours', 'Transport', 'Vie'];

const DEPENSES_INITIALES: Depense[] = [
  { id: 1, libelle: 'Cahier', montant: 35, categorie: 'Cours', validee: true },
  { id: 2, libelle: 'Transport', montant: 20, categorie: 'Transport', validee: false },
  { id: 3, libelle: 'Livre', montant: 120, categorie: 'Cours', validee: true },
  { id: 4, libelle: 'Café', montant: 15, categorie: 'Vie', validee: false },
];

/** Affichage d'un montant en MAD : 35 -> "35", 12.5 -> "12,50". */
const formaterMontant = (valeur: number): string => {
  const arrondi = Math.round(valeur * 100) / 100;
  return Number.isInteger(arrondi) ? String(arrondi) : arrondi.toFixed(2).replace('.', ',');
};

/** Un montant accepte : 12, 12.5, 12,5 (mais pas -4, abc, ni 12,345). */
const MONTANT_ACCEPTE = /^\d+(?:[.,]\d+)?$/;

type Saisie = { libelle: string; montant: number; categorie: Categorie };
type ResultatValidation = { ok: true; valeur: Saisie } | { ok: false; message: string };

const validerSaisie = (
  libelleBrut: string,
  montantBrut: string,
  categorie: Categorie
): ResultatValidation => {
  const libelle = libelleBrut.trim();
  if (libelle.length === 0) {
    return { ok: false, message: 'Le libellé est obligatoire (pas seulement des espaces).' };
  }

  const montantTexte = montantBrut.trim();
  if (montantTexte.length === 0) {
    return { ok: false, message: 'Le montant est obligatoire.' };
  }
  if (!MONTANT_ACCEPTE.test(montantTexte)) {
    return {
      ok: false,
      message: 'Le montant doit être un nombre positif, par exemple 12,5.',
    };
  }

  const montant = Number(montantTexte.replace(',', '.'));
  if (!Number.isFinite(montant)) {
    return { ok: false, message: 'Le montant doit être un nombre positif, par exemple 12,5.' };
  }
  if (montant <= 0) {
    return { ok: false, message: 'Le montant doit être supérieur à 0.' };
  }

  const decimales = montantTexte.split(/[.,]/)[1];
  if (decimales && decimales.length > 2) {
    return {
      ok: false,
      message: 'Le montant ne peut pas avoir plus de deux chiffres après la virgule.',
    };
  }

  return { ok: true, valeur: { libelle, montant: Math.round(montant * 100) / 100, categorie } };
};

export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(DEPENSES_INITIALES);
  const [prochainId, setProchainId] = useState<number>(DEPENSES_INITIALES.length + 1);

  const [libelle, setLibelle] = useState('');
  const [montant, setMontant] = useState('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');
  const [erreur, setErreur] = useState<string | null>(null);

  const [idEnEdition, setIdEnEdition] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<Filtre>('toutes');

  // Les statistiques portent toujours sur toutes les dépenses, jamais sur la liste filtrée.
  const statistiques = useMemo(() => {
    const total = depenses.reduce((somme, d) => somme + d.montant, 0);
    const valide = depenses
      .filter((d) => d.validee)
      .reduce((somme, d) => somme + d.montant, 0);
    return {
      nombre: depenses.length,
      total,
      valide,
      attente: total - valide,
      depassement: Math.max(0, Math.round((total - BUDGET_DEPART) * 100) / 100),
      reste: Math.round((BUDGET_DEPART - total) * 100) / 100,
    };
  }, [depenses]);

  // Le filtre ne change que les cartes affichées.
  const depensesVisibles = useMemo(
    () => (filtre === 'attente' ? depenses.filter((d) => !d.validee) : depenses),
    [depenses, filtre]
  );

  const reinitialiserFormulaire = () => {
    setLibelle('');
    setMontant('');
    setCategorie('Cours');
    setErreur(null);
    setIdEnEdition(null);
  };

  const enregistrer = () => {
    const resultat = validerSaisie(libelle, montant, categorie);
    if (!resultat.ok) {
      setErreur(resultat.message);
      return;
    }

    if (idEnEdition !== null) {
      // Modification : même identifiant, tableau mis à jour de façon immuable.
      setDepenses((precedentes) =>
        precedentes.map((d) => (d.id === idEnEdition ? { ...d, ...resultat.valeur } : d))
      );
    } else {
      const nouvelle: Depense = { id: prochainId, ...resultat.valeur, validee: false };
      setDepenses((precedentes) => [...precedentes, nouvelle]);
      setProchainId((precedent) => precedent + 1);
    }

    reinitialiserFormulaire();
  };

  const basculerStatut = (id: number) => {
    setDepenses((precedentes) =>
      precedentes.map((d) => (d.id === id ? { ...d, validee: !d.validee } : d))
    );
  };

  const supprimer = (id: number) => {
    setDepenses((precedentes) => precedentes.filter((d) => d.id !== id));
    // Si l'élément supprimé était en cours d'édition, on quitte proprement le mode édition.
    if (idEnEdition === id) {
      reinitialiserFormulaire();
    }
  };

  const commencerModification = (depense: Depense) => {
    setLibelle(depense.libelle);
    setMontant(formaterMontant(depense.montant));
    setCategorie(depense.categorie);
    setErreur(null);
    setIdEnEdition(depense.id);
  };

  const entete = (
    <View>
      <View style={styles.entete}>
        <Text style={styles.titre}>CampusBudget</Text>
        <Text style={styles.sousTitre}>Mes dépenses étudiantes</Text>

        <View style={styles.bandeauStats}>
          <Text style={styles.statTotal}>Total : {formaterMontant(statistiques.total)} MAD</Text>
          <Text
            style={[
              styles.statBudget,
              statistiques.depassement > 0 ? styles.texteAlerte : styles.texteOk,
            ]}
          >
            {statistiques.depassement > 0
              ? `Budget dépassé de ${formaterMontant(statistiques.depassement)} MAD`
              : `Budget restant : ${formaterMontant(statistiques.reste)} MAD`}
          </Text>
        </View>

        <View style={styles.ligneDetailStats}>
          <Text style={styles.detailStat}>
            {statistiques.nombre} dépense{statistiques.nombre > 1 ? 's' : ''}
          </Text>
          <Text style={styles.detailStat}>Validé : {formaterMontant(statistiques.valide)} MAD</Text>
          <Text style={styles.detailStat}>En attente : {formaterMontant(statistiques.attente)} MAD</Text>
        </View>
      </View>

      <View style={styles.carte}>
        <Text style={styles.titreSection}>
          {idEnEdition === null ? 'Nouvelle dépense' : 'Modifier la dépense'}
        </Text>

        <TextInput
          style={styles.champ}
          placeholder="Libellé (ex. Photocopies)"
          placeholderTextColor="#9CA3AF"
          value={libelle}
          onChangeText={setLibelle}
          autoCapitalize="sentences"
          testID="champ-libelle"
        />

        <TextInput
          style={styles.champ}
          placeholder="Montant en MAD (ex. 12,5)"
          placeholderTextColor="#9CA3AF"
          value={montant}
          onChangeText={setMontant}
          keyboardType="decimal-pad"
          testID="champ-montant"
        />

        <View style={styles.ligneCategories}>
          {CATEGORIES.map((c) => {
            const actif = c === categorie;
            return (
              <Pressable
                key={c}
                onPress={() => setCategorie(c)}
                style={[styles.puce, actif && styles.puceActive]}
                testID={`categorie-${c}`}
              >
                <Text style={[styles.textePuce, actif && styles.textePuceActif]}>{c}</Text>
              </Pressable>
            );
          })}
        </View>

        {erreur !== null && (
          <Text style={styles.erreur} testID="message-erreur">
            {erreur}
          </Text>
        )}

        <View style={styles.ligneActions}>
          <Pressable
            style={[styles.bouton, styles.boutonPrimaire]}
            onPress={enregistrer}
            testID="bouton-principal"
          >
            <Text style={styles.texteBoutonPrimaire}>
              {idEnEdition === null ? 'Ajouter' : 'Enregistrer'}
            </Text>
          </Pressable>

          {idEnEdition !== null && (
            <Pressable
              style={[styles.bouton, styles.boutonNeutre]}
              onPress={reinitialiserFormulaire}
              testID="bouton-annuler"
            >
              <Text style={styles.texteBoutonNeutre}>Annuler</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.ligneFiltres}>
        <Text style={styles.libelleFiltre}>Filtre :</Text>
        <Pressable
          onPress={() => setFiltre('toutes')}
          style={[styles.filtre, filtre === 'toutes' && styles.filtreActif]}
          testID="filtre-toutes"
        >
          <Text style={[styles.texteFiltre, filtre === 'toutes' && styles.texteFiltreActif]}>
            Toutes
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setFiltre('attente')}
          style={[styles.filtre, filtre === 'attente' && styles.filtreActif]}
          testID="filtre-attente"
        >
          <Text style={[styles.texteFiltre, filtre === 'attente' && styles.texteFiltreActif]}>
            En attente
          </Text>
        </Pressable>
      </View>
    </View>
  );

  const rendreDepense = ({ item }: { item: Depense }) => {
    const enCours = item.id === idEnEdition;
    return (
      <View style={[styles.carte, styles.carteDepense, enCours && styles.carteEnEdition]} testID={`carte-${item.id}`}>
        <View style={styles.ligneDepense}>
          <Text style={styles.libelleDepense}>{item.libelle}</Text>
          <Text style={styles.montantDepense}>{formaterMontant(item.montant)} MAD</Text>
        </View>

        <View style={styles.ligneMeta}>
          <Text style={styles.etiquetteCategorie}>{item.categorie}</Text>
          <Text
            style={[
              styles.etiquetteStatut,
              item.validee ? styles.statutValide : styles.statutAttente,
            ]}
            testID={`statut-${item.id}`}
          >
            {item.validee ? 'Validée' : 'En attente'}
          </Text>
        </View>

        <View style={styles.ligneBoutonsDepense}>
          <Pressable
            onPress={() => basculerStatut(item.id)}
            style={[styles.miniBouton, styles.miniValider]}
            testID={`valider-${item.id}`}
          >
            <Text style={styles.texteMiniBouton}>{item.validee ? 'Remettre en attente' : 'Valider'}</Text>
          </Pressable>
          <Pressable
            onPress={() => commencerModification(item)}
            style={[styles.miniBouton, styles.miniModifier]}
            testID={`modifier-${item.id}`}
          >
            <Text style={styles.texteMiniBouton}>Modifier</Text>
          </Pressable>
          <Pressable
            onPress={() => supprimer(item.id)}
            style={[styles.miniBouton, styles.miniSupprimer]}
            testID={`supprimer-${item.id}`}
          >
            <Text style={styles.texteMiniBouton}>Supprimer</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const listeVide = (
    <View style={styles.carteVide} testID="liste-vide">
      <Text style={styles.texteVide}>
        {depenses.length === 0
          ? 'Aucune dépense : la liste est vide.'
          : 'Aucune dépense en attente pour ce filtre.'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.ecran}>
      <StatusBar barStyle="dark-content" />
      <FlatList
        data={depensesVisibles}
        keyExtractor={(item) => String(item.id)}
        renderItem={rendreDepense}
        ListHeaderComponent={entete}
        ListEmptyComponent={listeVide}
        contentContainerStyle={styles.contenu}
        keyboardShouldPersistTaps="handled"
        testID="liste-depenses"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: '#F3F4F6' },
  contenu: { padding: 16, paddingBottom: 40 },
  entete: {
    backgroundColor: '#1E3A8A',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
  },
  titre: { color: '#FFFFFF', fontSize: 26, fontWeight: '700' },
  sousTitre: { color: '#C7D2FE', fontSize: 14, marginTop: 2, marginBottom: 14 },
  bandeauStats: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    padding: 12,
  },
  statTotal: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  statBudget: { fontSize: 15, fontWeight: '600', marginTop: 4 },
  texteOk: { color: '#BBF7D0' },
  texteAlerte: { color: '#FECACA' },
  ligneDetailStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  detailStat: { color: '#E0E7FF', fontSize: 13, marginRight: 8, marginBottom: 4 },
  carte: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  titreSection: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 12 },
  champ: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
    marginBottom: 10,
    backgroundColor: '#F9FAFB',
  },
  ligneCategories: { flexDirection: 'row', marginBottom: 10 },
  puce: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  puceActive: { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' },
  textePuce: { color: '#374151', fontSize: 14 },
  textePuceActif: { color: '#FFFFFF', fontWeight: '600' },
  erreur: {
    color: '#B91C1C',
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    marginBottom: 10,
  },
  ligneActions: { flexDirection: 'row' },
  bouton: {
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  boutonPrimaire: { backgroundColor: '#2563EB', flex: 1 },
  texteBoutonPrimaire: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  boutonNeutre: { backgroundColor: '#E5E7EB' },
  texteBoutonNeutre: { color: '#374151', fontWeight: '600', fontSize: 15 },
  ligneFiltres: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  libelleFiltre: { color: '#4B5563', fontSize: 14, marginRight: 8 },
  filtre: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  filtreActif: { backgroundColor: '#111827', borderColor: '#111827' },
  texteFiltre: { color: '#374151', fontSize: 14 },
  texteFiltreActif: { color: '#FFFFFF', fontWeight: '600' },
  carteDepense: { paddingVertical: 14 },
  carteEnEdition: { borderWidth: 2, borderColor: '#2563EB' },
  ligneDepense: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  libelleDepense: { fontSize: 17, fontWeight: '600', color: '#111827', flexShrink: 1, marginRight: 8 },
  montantDepense: { fontSize: 17, fontWeight: '700', color: '#111827' },
  ligneMeta: { flexDirection: 'row', marginTop: 8, marginBottom: 10 },
  etiquetteCategorie: {
    fontSize: 12,
    color: '#1E3A8A',
    backgroundColor: '#E0E7FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginRight: 8,
    overflow: 'hidden',
  },
  etiquetteStatut: {
    fontSize: 12,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  statutValide: { backgroundColor: '#DCFCE7', color: '#166534' },
  statutAttente: { backgroundColor: '#FEF3C7', color: '#92400E' },
  ligneBoutonsDepense: { flexDirection: 'row', flexWrap: 'wrap' },
  miniBouton: {
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginRight: 8,
    marginBottom: 6,
  },
  miniValider: { backgroundColor: '#059669' },
  miniModifier: { backgroundColor: '#4B5563' },
  miniSupprimer: { backgroundColor: '#DC2626' },
  texteMiniBouton: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  carteVide: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  texteVide: { color: '#6B7280', fontSize: 14, textAlign: 'center' },
});

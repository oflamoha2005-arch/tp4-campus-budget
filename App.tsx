import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  SafeAreaView,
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
  { id: 4, libelle: 'Cafe', montant: 15, categorie: 'Vie', validee: false },
];

function formatMontant(valeur: number): string {
  const arrondi = Math.round(valeur * 100) / 100;
  return Number.isInteger(arrondi) ? String(arrondi) : String(arrondi);
}

export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(DEPENSES_INITIALES);
  const [nextId, setNextId] = useState<number>(5);

  const [libelle, setLibelle] = useState<string>('');
  const [montant, setMontant] = useState<string>('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');
  const [erreur, setErreur] = useState<string>('');

  const [idEdition, setIdEdition] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<Filtre>('toutes');

  const nombreDepenses = depenses.length;
  const total = depenses.reduce((somme, d) => somme + d.montant, 0);
  const totalValide = depenses
    .filter((d) => d.validee)
    .reduce((somme, d) => somme + d.montant, 0);
  const totalAttente = depenses
    .filter((d) => !d.validee)
    .reduce((somme, d) => somme + d.montant, 0);
  const reste = BUDGET_DEPART - total;

  const depensesAffichees =
    filtre === 'attente' ? depenses.filter((d) => !d.validee) : depenses;

  const reinitialiserFormulaire = () => {
    setLibelle('');
    setMontant('');
    setCategorie('Cours');
    setErreur('');
    setIdEdition(null);
  };

  const validerSaisie = (): { libellePropre: string; montantNombre: number } | null => {
    const libellePropre = libelle.trim();
    if (libellePropre.length === 0) {
      setErreur('Veuillez saisir un libelle valide.');
      return null;
    }

    const montantPropre = montant.trim().replace(',', '.');
    if (montantPropre.length === 0) {
      setErreur('Veuillez saisir un montant.');
      return null;
    }

    if (!/^-?\d+(\.\d+)?$/.test(montantPropre)) {
      setErreur('Le montant doit etre un nombre valide.');
      return null;
    }

    const valeur = Number(montantPropre);
    if (Number.isNaN(valeur) || valeur <= 0) {
      setErreur('Le montant doit etre superieur a 0.');
      return null;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(montantPropre)) {
      setErreur('Le montant doit avoir au maximum deux chiffres apres la virgule.');
      return null;
    }

    return { libellePropre, montantNombre: valeur };
  };

  const gererSoumission = () => {
    const resultat = validerSaisie();
    if (!resultat) {
      return;
    }

    const { libellePropre, montantNombre } = resultat;

    if (idEdition !== null) {
      setDepenses((precedentes) =>
        precedentes.map((d) =>
          d.id === idEdition
            ? {
                ...d,
                libelle: libellePropre,
                montant: montantNombre,
                categorie,
              }
            : d
        )
      );
      reinitialiserFormulaire();
      return;
    }

    const nouvelleDepense: Depense = {
      id: nextId,
      libelle: libellePropre,
      montant: montantNombre,
      categorie,
      validee: false,
    };

    setDepenses((precedentes) => [...precedentes, nouvelleDepense]);
    setNextId((idActuel) => idActuel + 1);
    reinitialiserFormulaire();
  };

  const basculerStatut = (id: number) => {
    setDepenses((precedentes) =>
      precedentes.map((d) =>
        d.id === id ? { ...d, validee: !d.validee } : d
      )
    );
  };

  const commencerEdition = (depense: Depense) => {
    setLibelle(depense.libelle);
    setMontant(String(depense.montant));
    setCategorie(depense.categorie);
    setErreur('');
    setIdEdition(depense.id);
  };

  const supprimerDepense = (id: number) => {
    setDepenses((precedentes) => precedentes.filter((d) => d.id !== id));
    if (idEdition === id) {
      reinitialiserFormulaire();
    }
  };

  const renderHeader = () => (
    <View>
      <View style={styles.header}>
        <Text style={styles.titre}>CampusBudget</Text>
        <Text style={styles.sousTitre}>Suivi des depenses etudiantes</Text>
      </View>

      <View style={styles.statsCard}>
        <Text style={styles.statsLignePrincipale}>
          Total : {formatMontant(total)} MAD ({nombreDepenses} depenses)
        </Text>
        <Text style={[styles.budgetTexte, reste < 0 ? styles.budgetDepasse : styles.budgetOk]}>
          {reste >= 0
            ? `Budget restant : ${formatMontant(reste)} MAD`
            : `Budget depasse de ${formatMontant(Math.abs(reste))} MAD`}
        </Text>
        <View style={styles.statsDetails}>
          <Text style={styles.statsDetailItem}>
            Valide : {formatMontant(totalValide)} MAD
          </Text>
          <Text style={styles.statsDetailItem}>
            En attente : {formatMontant(totalAttente)} MAD
          </Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitre}>
          {idEdition !== null ? 'Modifier la depense' : 'Nouvelle depense'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Libelle (ex: Cahier)"
          value={libelle}
          onChangeText={(texte) => {
            setLibelle(texte);
            if (erreur) setErreur('');
          }}
        />

        <TextInput
          style={styles.input}
          placeholder="Montant en MAD (ex: 12.5)"
          keyboardType="decimal-pad"
          value={montant}
          onChangeText={(texte) => {
            setMontant(texte);
            if (erreur) setErreur('');
          }}
        />

        <View style={styles.categoriesRow}>
          {CATEGORIES.map((cat) => {
            const active = categorie === cat;
            return (
              <Pressable
                key={cat}
                style={[styles.catBtn, active && styles.catBtnActive]}
                onPress={() => setCategorie(cat)}
              >
                <Text style={[styles.catBtnText, active && styles.catBtnTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {erreur !== '' && <Text style={styles.erreurTexte}>{erreur}</Text>}

        <View style={styles.formActions}>
          <Pressable style={styles.submitBtn} onPress={gererSoumission}>
            <Text style={styles.submitBtnText}>
              {idEdition !== null ? 'Enregistrer' : 'Ajouter'}
            </Text>
          </Pressable>

          {idEdition !== null && (
            <Pressable style={styles.cancelBtn} onPress={reinitialiserFormulaire}>
              <Text style={styles.cancelBtnText}>Annuler</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.filtresRow}>
        <Pressable
          style={[styles.filtreBtn, filtre === 'toutes' && styles.filtreBtnActive]}
          onPress={() => setFiltre('toutes')}
        >
          <Text
            style={[
              styles.filtreBtnText,
              filtre === 'toutes' && styles.filtreBtnTextActive,
            ]}
          >
            Toutes ({depenses.length})
          </Text>
        </Pressable>

        <Pressable
          style={[styles.filtreBtn, filtre === 'attente' && styles.filtreBtnActive]}
          onPress={() => setFiltre('attente')}
        >
          <Text
            style={[
              styles.filtreBtnText,
              filtre === 'attente' && styles.filtreBtnTextActive,
            ]}
          >
            En attente ({depenses.filter((d) => !d.validee).length})
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={depensesAffichees}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={renderHeader()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              {depenses.length === 0
                ? 'Aucune depense enregistree pour le moment.'
                : 'Aucune depense en attente.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.cardLibelle}>{item.libelle}</Text>
              <Text style={styles.cardMontant}>{formatMontant(item.montant)} MAD</Text>
            </View>

            <Text style={styles.cardMeta}>
              {item.categorie} | {item.validee ? 'Validee' : 'En attente'}
            </Text>

            <View style={styles.cardActions}>
              <Pressable
                style={[styles.actionBtn, styles.validateBtn]}
                onPress={() => basculerStatut(item.id)}
              >
                <Text style={styles.actionBtnText}>
                  {item.validee ? 'Mettre en attente' : 'Valider'}
                </Text>
              </Pressable>

              <Pressable
                style={[styles.actionBtn, styles.editBtn]}
                onPress={() => commencerEdition(item)}
              >
                <Text style={styles.actionBtnText}>Modifier</Text>
              </Pressable>

              <Pressable
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={() => supprimerDepense(item.id)}
              >
                <Text style={styles.deleteBtnText}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f5f8',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    backgroundColor: '#0f2d6b',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    alignItems: 'center',
  },
  titre: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  sousTitre: {
    color: '#d9e3f5',
    fontSize: 13,
    marginTop: 2,
  },
  statsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#dce2ec',
  },
  statsLignePrincipale: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1b2430',
  },
  budgetTexte: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  budgetOk: {
    color: '#1b6e3a',
  },
  budgetDepasse: {
    color: '#b42318',
  },
  statsDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#edf1f6',
  },
  statsDetailItem: {
    fontSize: 13,
    color: '#475467',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#dce2ec',
  },
  sectionTitre: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1b2430',
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#d0d5dd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
  },
  categoriesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  catBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  catBtnActive: {
    backgroundColor: '#0f2d6b',
    borderColor: '#0f2d6b',
  },
  catBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#344054',
  },
  catBtnTextActive: {
    color: '#ffffff',
  },
  erreurTexte: {
    color: '#b42318',
    fontSize: 13,
    marginBottom: 10,
  },
  formActions: {
    flexDirection: 'row',
    gap: 8,
  },
  submitBtn: {
    flex: 1,
    backgroundColor: '#0f2d6b',
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  cancelBtn: {
    backgroundColor: '#e4e7ec',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#344054',
    fontSize: 14,
    fontWeight: '600',
  },
  filtresRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filtreBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  filtreBtnActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#1d4ed8',
  },
  filtreBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#344054',
  },
  filtreBtnTextActive: {
    color: '#ffffff',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#dce2ec',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLibelle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1b2430',
  },
  cardMontant: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f2d6b',
  },
  cardMeta: {
    fontSize: 13,
    color: '#475467',
    marginTop: 4,
    marginBottom: 10,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
  },
  validateBtn: {
    backgroundColor: '#e8f5ee',
  },
  editBtn: {
    backgroundColor: '#e8effc',
  },
  deleteBtn: {
    backgroundColor: '#fdecec',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1b2430',
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#b42318',
  },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dce2ec',
  },
  emptyText: {
    fontSize: 14,
    color: '#475467',
  },
});

"""Textes des messages vocaux et de la messagerie vocale.

Règles : aucun indice décisif, Gaëtan jamais suspect, la maîtresse jamais nommée.
La transcription affichée dans le jeu est dans src/server/scenario/extra/media.ts (à garder en phase :
build.py affiche la durée réelle de chaque fichier pour mettre à jour le champ `duration`).
"""

# id de l’item → (personnage, fond, script, durée imposée en s | None)
VOICE = {
    # ————— messages déjà présents dans content.ts (durées affichées imposées)
    "mam-1": ("maman", "cuisine_maman", ["Mon loulou, t’es où ?", "Réponds à ta mère."], 4.0),
    "cam-5": ("camille", "urgences", ["T’es rentré ?", "Réponds, s’il te plaît.", "Je sors de garde."], 5.0),
    "jo-5": ("jojo", "soiree", ["Frérot.", "J’ai trouvé l’amour.", "Elle s’appelle Bruno. Ou Bruna.", "Bref, c’est sérieux."], 6.0),

    # ————— nouveaux messages vocaux (extra/media.ts)
    "b3-cam-voc1": ("camille", "urgences", [
        "Bon. Je t’envoie un vocal parce que j’ai pas le temps d’écrire.",
        "Je suis en pause. Enfin, en pause… je suis debout à côté de la machine à café qui marche plus.",
        ("breath", 0.5),
        "Donc. Toi tu réponds pas, mon frère répond pas, je suppose que vous dormez comme des bébés.",
        "Ou alors vous êtes encore en train de danser, ce qui serait très surprenant venant de lui.",
        ("pause", 0.6),
        "Non mais attends, il faut que je te raconte ma nuit.",
        "Alors. À minuit, on a eu un monsieur qui avait avalé une télécommande.",
        "Pas les piles. La télécommande. Entière.",
        "Il voulait changer de chaîne, apparemment.",
        ("breath", 0.45),
        "Ensuite madame Leroux est revenue. Tu sais, la dame qui vient tous les samedis.",
        "Cette fois, elle avait perdu son dentier.",
        "Et devine où on l’a retrouvé ? Dans son sac à main.",
        "Elle nous a dit : ah ben oui, c’est là que je le range.",
        ("pause", 0.7),
        "Et le nouvel interne, Kévin, il s’est encore évanoui devant une prise de sang.",
        "Pas la sienne. Celle d’un patient.",
        "Je l’ai mis sur un brancard à côté du patient. Ils ont sympathisé.",
        ("sfx", "beep", 0.15),
        ("breath", 0.5),
        "Bref. Je sais pas pourquoi je te raconte tout ça.",
        "Ah si. Est-ce que tu peux passer à la maison pour Biscotte ?",
        "Non. Attends. Tu lui donnes pas à manger, je l’ai déjà fait.",
        "Mais tu peux la regarder. Elle aime bien qu’on la regarde.",
        "Et si elle te fait le coup du regard triste devant la gamelle, c’est du cinéma.",
        "Elle a mangé. Elle a mangé deux fois. Elle a même mangé un élastique, mais ça, c’est une autre histoire.",
        ("pause", 0.6),
        "Et il faut racheter des croquettes. Au saumon. Pas au poulet.",
        "Elle déteste le poulet. Enfin, elle mange le poulet, mais après elle me regarde avec mépris.",
        ("breath", 0.4),
        "Euh… qu’est-ce que je voulais dire…",
        ("pause", 0.9),
        "Ah oui. J’espère que t’as pas fait de bêtises avec ton patron.",
        "Je te connais. Quand tu dis « je vais leur montrer qui je suis », en général, ils voient surtout qui tu es.",
        ("breath", 0.45),
        "Voilà. Rappelle-moi. Ou écris-moi. Ou envoie-moi un vocal. Mais un court, hein. Pas comme moi.",
        "Bisous. Je t’aime.",
        ("pause", 0.4),
        "Ah, Kévin se réveille. Kévin ! Kévin, reste allongé !",
        "Bon, je te laisse.",
    ], None),

    "b3-cam-voc2": ("camille", "parking", [
        "Max. Max, c’est quoi cette histoire ?",
        "La police m’a appelée. Pour meurtre ? Toi ?",
        ("breath", 0.5),
        "Tu mets les araignées dehors dans un verre.",
        "Tu t’excuses quand tu te cognes dans un poteau.",
        "La semaine dernière, tu as demandé pardon à l’aspirateur.",
        ("pause", 0.5),
        "Ils m’ont demandé si tu étais violent. J’ai dit : oui, avec le café.",
        "Je crois que j’aurais pas dû dire ça.",
        ("breath", 0.45),
        "Bon. Je peux pas partir, il me reste quatre heures de garde.",
        "Mais tu vas t’en sortir. Tu as un avocat ? Prends un avocat.",
        "Pas celui de la pub à la radio, hein. Un vrai.",
        ("pause", 0.4),
        "Et mange quelque chose. Même si c’est dégoûtant. Je sais que c’est dégoûtant.",
        "Je t’aime, gros nul. Rappelle-moi dès que tu peux.",
    ], None),

    "b3-mam-voc1": ("maman", "cuisine_maman", [
        "Allô ? Ça enregistre ?",
        "Le petit rond rouge, là, il est rouge. Bon.",
        "Mon loulou, c’est maman.",
        ("breath", 0.5),
        "Je t’ai écrit, je t’ai appelé quatorze fois. Quinze avec celle de tout à l’heure, mais celle-là je me suis trompée, j’ai appelé la pharmacie.",
        "J’ai allumé deux cierges. Le curé m’a dit qu’un seul suffisait.",
        "Je lui ai dit : vous, vous n’avez pas d’enfant.",
        ("pause", 0.6),
        "Ta tante Josiane dit qu’il faut prier saint Expédit, c’est le saint des causes urgentes.",
        "Je lui ai mis un émoji mains jointes. Deux émojis mains jointes. Et un petit cœur.",
        "Et un émoji qui pleure. Mais qui pleure de joie. Je sais pas lequel c’est, ils se ressemblent tous.",
        ("breath", 0.5),
        "Et n’oublie pas dimanche, c’est l’anniversaire de mamie Josette. Quatre-vingt-dix ans !",
        "Elle a dit que si tu viens pas cette année, elle donne ta part de gâteau au chien.",
        "Elle a pas de chien. Mais elle va en prendre un exprès.",
        ("pause", 0.5),
        "J’ai partagé ta photo de communion sur Facebouc, pour que tout le monde prie pour toi.",
        "Il y a déjà trente-deux j’aime. Ton oncle Bernard a mis un pouce. Je sais pas si c’est gentil.",
        ("breath", 0.4),
        "Bon, je te rappelle tout de suite. Bisous mon loulou.",
        "Comment on arrête ? Le rond rouge…",
        "Point. Point d’exclamation. Cœur. Cœur. Mains jointes.",
    ], None),

    "b3-jo-voc1": ("jojo", "cuisine_bruno", [
        "Frérot. Je chuchote parce qu’elle dort encore.",
        "Enfin, il. Enfin, Bruno. Je sais plus.",
        "Mais c’est pas grave, frérot. L’amour, ça a pas de pronom.",
        ("breath", 0.4),
        "Il m’a fait des lasagnes. À sept heures du matin. Avec de la béchamel maison.",
        "Personne m’a jamais fait de béchamel, frérot. Même pas ma mère. Ma mère, elle fait des coquillettes.",
        ("pause", 0.5),
        "Il a des mains énormes. Genre, vraiment énormes. Ça m’a rassuré.",
        "Il a ouvert un pot de cornichons avec deux doigts.",
        "Et il danse trop bien. J’ai mal à des muscles que je savais pas que j’avais.",
        "J’ai un muscle dans le dos qui s’appelle, je crois, le regret.",
        ("breath", 0.45),
        "Camille m’a laissé un message, j’ai pas tout compris, y avait le mot police dedans.",
        "Si t’as besoin de mes talents, frérot, appelle-moi. Je suis à fond.",
        "Enfin, après les lasagnes.",
    ], None),

    "b3-av-voc1": ("avocat", "bureau_avocat", [
        "Monsieur Duroc.",
        "Ceci est un essai de message vocal.",
        "Ma petite-nièce m’assure qu’il s’agit du moyen le plus moderne de correspondre.",
        ("pause", 0.6),
        "Je ne vois cependant pas où l’on appose sa signature.",
        ("sfx", "meow", 0.5),
        "Montesquieu, descends du Code pénal.",
        "Pardonnez-moi. Mon chat a des opinions sur la procédure.",
        ("pause", 0.5),
        "Je vous écrirai désormais, comme il se doit.",
        "Veuillez agréer, Monsieur, l’expression de mes salutations distinguées.",
        ("pause", 0.8),
        "Comment arrête-t-on cet appareil ? Faut-il appuyer sur la…",
    ], None),

    # ————— messagerie vocale (proposée à A1 : à créer avec ces id exacts)
    "vm-annonce": ("max", "silence", [
        "Salut, c’est Max.",
        "Je suis sûrement en réunion de synergie transverse, ou alors je fais semblant.",
        "Laissez un message après le bip. Ou pas. Je suis pas votre père.",
    ], None),
    "vm-maman-1": ("maman", "cuisine_maman", [
        "Oui, bonjour, c’est la maman de Max. Brigitte. Duroc.",
        "Mon loulou, si tu entends ce message, c’est que tu ne réponds pas.",
        "Rappelle ta mère. Je fais un gratin. Je le fais quand même, au cas où.",
        ("pause", 0.4),
        "Comment on raccroche, ce truc ?",
    ], None),
    "vm-synergex": ("rh", "silence", [
        "Bonjour Monsieur Duroc, Sandrine, service des Ressources humaines de Synergex.",
        "Je vous rappelle que votre badge sera désactivé lundi à neuf heures.",
        "Merci de restituer votre mug « Champion de la synergie », ainsi que la plante verte de l’accueil, que vous avez, je cite, adoptée.",
        "Bonne journée, et restez mieux.",
    ], None),

    # ————— vocaux servis dont le script d’origine n’était pas versionné : textes = transcriptions de
    # src/server/scenario/extra/messaging.ts (a-cam-v2 : texte intégral inconnu, non régénéré)
    "a-cam-v1": ("camille", "urgences", [
        "Alors écoute, je te fais un vocal rapide parce que je suis en pause.",
        "Donc là, on a un monsieur qui arrive avec une télécommande… je te passe les détails, mais elle marchait encore.",
        "Elle a changé de chaîne pendant la radio, je te jure.",
    ], None),
    "a-jo-v1": ("jojo", "silence", [
        "Frérot. Chemise à paillettes, pantalon pattes d’éléphant, et j’ai trouvé une perruque dans le grenier de ma mère.",
        "Je suis prêt. Le monde, lui, ne l’est pas.",
    ], None),
    "a-disco-v1": ("kelly", "soiree", [
        "ON EST LÀÀÀ !", "Steven, arrête de filmer !", "ha ha ha !",
    ], None),
    "vm-jojo": ("jojo", "silence", [
        "Frérot ! T’es sur messagerie, t’es nul.",
        "Écoute, j’ai rencontré quelqu’un. Elle a des mains énormes, c’est rassurant.",
        "Rappelle-moi. Ou pas, je suis occupé. Rappelle quand même.",
    ], None),
    "vm-jojo-2": ("jojo", "silence", [
        "Frérot, c’est encore moi. Bruno te passe le bonjour. Enfin Bruna.",
        "Bref : si t’as un truc à pirater, appelle. Mais pas pendant le brunch.",
    ], None),
    "vm-camille": ("camille", "urgences", [
        "Coucou, c’est moi, petite pause.", "Bois de l’eau. De l’EAU, Max.",
        "Et sois gentil avec mon frère…",
    ], None),
    "vm-dentiste": ("rh", "silence", [
        "Bonjour, ici le cabinet du docteur El Yazidi.",
        "Petit rappel pour votre rendez-vous de jeudi.",
        "Merci d’arriver cinq minutes en avance, et avec vos dents.",
    ], None),
    "vm-josette": ("josette", "cuisine_maman", [
        "Allô ? Allô, Maxime ? C’est mamie.", ("pause", 0.6),
        "Je crois que c’est le répondeur. Bonjour, le répondeur.",
        "Dites à Maxime que mamie a appelé. Il pleut ici. J’ai fait un cake. Il penche. Voilà. Je raccroche.",
        "Où est le bouton…", "Josette, appuie sur le rouge…", "Ah, voilà.",
    ], None),
}

# Messagerie vocale : son téléphonique aussi.
VOICEMAIL = {"vm-annonce", "vm-maman-1", "vm-synergex"}

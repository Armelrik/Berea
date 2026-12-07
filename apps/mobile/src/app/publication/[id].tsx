import { CATEGORY_LABELS } from '@berea/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { Art } from '@/components/Art';
import { Icon } from '@/components/Icon';
import { TopBar } from '@/components/TopBar';
import { Button, Card, Chip, EmptyState, Notice, RefChip, Screen, T } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { usePosts } from '@/lib/posts';
import { now, uid, useActions, useStore } from '@/lib/store';
import { colors, radius, space } from '@/theme';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const posts = usePosts();
  const { state } = useStore();
  const actions = useActions();
  const [comment, setComment] = useState('');
  const post = posts.find((p) => p.id === id);

  if (!post)
    return (
      <View style={{ flex: 1 }}>
        <TopBar title="Publication" left="back" />
        <EmptyState icon="community" title="Publication introuvable" />
      </View>
    );

  const reacted = !!state.reacted[post.id];
  const reported = state.reported.includes(post.id);
  const comments = [...post.comments, ...(state.comments[post.id] ?? [])];

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Publication" left="back" />
      <Screen contentStyle={{ paddingTop: 0, paddingHorizontal: 0 }}>
        <View style={styles.banner}>
          <Art variant={post.art} />
        </View>
        <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
          <Chip label={CATEGORY_LABELS[post.category]} tone={post.category === 'bible-coran' ? 'gold' : 'soft'} />
          <Text style={T.h1}>{post.title}</Text>
          <Text style={T.caption}>
            {post.visibility === 'anonyme' ? 'Anonyme' : post.author} · {timeAgo(post.createdAt)}
          </Text>
          {reported && <Notice tone="gold">Vous avez signalé cette publication. Elle est masquée dans le fil en attendant la revue de la modération.</Notice>}
          {post.body.map((p, i) => (
            <Text key={i} style={[T.body, { fontSize: 16, lineHeight: 24 }]}>
              {p}
            </Text>
          ))}
          {post.references.length > 0 && (
            <View style={{ gap: 6 }}>
              <Text style={T.h3}>Références bibliques</Text>
              <View style={styles.wrap}>
                {post.references.map((r, i) => (
                  <RefChip key={i} r={r} />
                ))}
              </View>
            </View>
          )}
          {post.externalReferences?.length ? (
            <View style={{ gap: 6 }}>
              <Text style={T.h3}>Références coraniques</Text>
              <View style={styles.wrap}>
                {post.externalReferences.map((r) => (
                  <Chip key={r} label={r} tone="gold" />
                ))}
              </View>
            </View>
          ) : null}
          <Notice>Un témoignage exprime une expérience personnelle ; il ne constitue pas en soi une preuve historique ou doctrinale.</Notice>

          <View style={styles.actions}>
            <Pressable onPress={() => actions.toggleReaction(post.id)} style={styles.action} accessibilityRole="button" accessibilityState={{ selected: reacted }}>
              <Icon name="heart" size={18} color={reacted ? colors.danger : colors.ink} />
              <Text style={styles.actionText}>{post.reactions + (reacted ? 1 : 0)}</Text>
            </Pressable>
            <Pressable onPress={() => Share.share({ message: `${post.title}\n\n${post.excerpt}\n\n— via BEREA` })} style={styles.action} accessibilityRole="button">
              <Icon name="share" size={18} color={colors.ink} />
              <Text style={styles.actionText}>Partager</Text>
            </Pressable>
            <Pressable onPress={() => actions.report(post.id)} disabled={reported} style={styles.action} accessibilityRole="button">
              <Icon name="flag" size={18} color={reported ? colors.muted : colors.ink} />
              <Text style={styles.actionText}>{reported ? 'Signalé' : 'Signaler'}</Text>
            </Pressable>
          </View>

          <Text style={T.h2}>Commentaires ({comments.length})</Text>
          {comments.map((c) => (
            <Card key={c.id} style={{ padding: space.md, gap: 4 }}>
              <Text style={T.h3}>{c.author}</Text>
              <Text style={T.body}>{c.text}</Text>
              <Text style={T.caption}>{timeAgo(c.createdAt)}</Text>
            </Card>
          ))}
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Ajouter un commentaire respectueux…"
            placeholderTextColor={colors.muted}
            multiline
            style={styles.input}
            accessibilityLabel="Votre commentaire"
          />
          <Button
            label="Publier le commentaire"
            icon="send"
            disabled={!comment.trim()}
            onPress={() => {
              actions.addComment(post.id, { id: uid(), author: state.settings.displayName.trim() || 'Moi', text: comment.trim(), createdAt: now() });
              setComment('');
            }}
          />
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { height: 180 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actions: { flexDirection: 'row', gap: space.sm, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, paddingVertical: space.sm },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44 },
  actionText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: { minHeight: 80, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.md, fontSize: 15, color: colors.ink, textAlignVertical: 'top' },
});

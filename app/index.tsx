import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View, Text, Image, TouchableOpacity, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio, AVPlaybackStatusSuccess } from 'expo-av';
import { storyManifest, StoryEntry } from '@/assets/stories/manifest';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

const categories = ['Sleep', 'Focus', 'Nature', 'Kids'];

function StoryPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} className={`mr-3 px-4 py-2 rounded-full border ${active ? 'bg-white/15 border-white/50' : 'bg-white/5 border-white/10'}`}>
      <Text className={`text-sm font-semibold ${active ? 'text-white' : 'text-white/80'}`}>{label}</Text>
    </TouchableOpacity>
  );
}

function StoryCard({ story, onPress }: { story: StoryEntry; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} className="mr-4 w-40 rounded-3xl overflow-hidden">
      <Image source={story.cover} className="h-52 w-full" resizeMode="cover" />
      <LinearGradient colors={[story.tone + 'ee', '#0c1226']} className="px-3 py-3">
        <Text className="text-white font-semibold" numberOfLines={1}>{story.title}</Text>
        <Text className="text-white/60 text-xs mt-1" numberOfLines={1}>{story.narrator}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

function ListTile({ story, onPress, playing }: { story: StoryEntry; onPress: () => void; playing: boolean }) {
  return (
    <TouchableOpacity onPress={onPress} className="flex-row items-center justify-between py-3">
      <View className="flex-row items-center">
        <Image source={story.cover} className="h-16 w-16 rounded-2xl mr-4" />
        <View>
          <Text className="text-white font-semibold" numberOfLines={1}>{story.title}</Text>
          <Text className="text-white/60 text-xs" numberOfLines={1}>{story.subtitle}</Text>
          <Text className="text-white/60 text-xs mt-1">{story.duration} • {story.narrator}</Text>
        </View>
      </View>
      <View className={`h-10 w-10 rounded-full items-center justify-center ${playing ? 'bg-white' : 'bg-white/10'}`}>
        <Ionicons name={playing ? 'pause' : 'play'} size={18} color={playing ? '#0c1226' : 'white'} />
      </View>
    </TouchableOpacity>
  );
}

export default function CalmClone() {
  const [selectedCategory, setSelectedCategory] = useState('Sleep');
  const [currentStory, setCurrentStory] = useState<StoryEntry | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [playbackStatus, setPlaybackStatus] = useState<AVPlaybackStatusSuccess | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: true });
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  const featuredStory = useMemo(() => storyManifest.find((story) => story.category === 'Sleep') ?? storyManifest[0], []);
  const curatedList = useMemo(() => storyManifest.filter((story) => story.category === selectedCategory), [selectedCategory]);

  const togglePlay = async (story: StoryEntry) => {
    try {
      setIsLoading(true);
      if (currentStory?.slug !== story.slug) {
        if (soundRef.current) {
          await soundRef.current.unloadAsync();
        }
        const { sound, status } = await Audio.Sound.createAsync(story.audio, { shouldPlay: true });
        sound.setOnPlaybackStatusUpdate((statusUpdate) => {
          if (statusUpdate.isLoaded) {
            setPlaybackStatus(statusUpdate as AVPlaybackStatusSuccess);
          }
        });
        soundRef.current = sound;
        setCurrentStory(story);
        setPlaybackStatus(status as AVPlaybackStatusSuccess);
        return;
      }

      if (playbackStatus?.isPlaying) {
        await soundRef.current?.pauseAsync();
      } else {
        await soundRef.current?.playAsync();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const isPlayingStory = (story: StoryEntry) => currentStory?.slug === story.slug && playbackStatus?.isPlaying;
  const progressText = useMemo(() => {
    if (!playbackStatus?.positionMillis || !playbackStatus?.durationMillis) return 'Just started';
    const pct = Math.round((playbackStatus.positionMillis / playbackStatus.durationMillis) * 100);
    return `${pct}% listened`;
  }, [playbackStatus]);

  return (
    <View className="flex-1 bg-[#0c1226]">
      <StatusBar style="light" />
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 140 }}>
        <ImageBackground source={featuredStory.cover} resizeMode="cover" className="w-full h-80">
          <LinearGradient colors={['rgba(12,18,38,0.15)', '#0c1226']} locations={[0.1, 0.8]} className="flex-1 px-6 pt-16 pb-6">
            <View className="flex-row items-center justify-between mb-6">
              <View>
                <Text className="text-white/80 text-xs">Welcome back</Text>
                <Text className="text-white text-2xl font-semibold mt-1">Your calm space</Text>
              </View>
              <View className="h-12 w-12 rounded-full bg-white/15 items-center justify-center">
                <Ionicons name="leaf" size={22} color="white" />
              </View>
            </View>
            <View className="flex-1 justify-end">
              <Text className="text-white/80 text-xs uppercase tracking-[2px]">Tonight's feature</Text>
              <Text className="text-white text-3xl font-semibold mt-2" numberOfLines={1}>{featuredStory.title}</Text>
              <Text className="text-white/80 mt-2" numberOfLines={2}>{featuredStory.subtitle}</Text>
              <View className="flex-row items-center mt-4">
                <TouchableOpacity disabled={isLoading} onPress={() => togglePlay(featuredStory)} className="flex-row items-center bg-white rounded-full px-5 py-3 mr-3">
                  <Ionicons name={isPlayingStory(featuredStory) ? 'pause' : 'play'} size={20} color="#0c1226" />
                  <Text className="text-[#0c1226] font-semibold ml-2">{isPlayingStory(featuredStory) ? 'Pause' : 'Play'}</Text>
                </TouchableOpacity>
                <View className="flex-row items-center">
                  <Ionicons name="time" size={18} color="white" />
                  <Text className="text-white/80 ml-2">{featuredStory.duration}</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </ImageBackground>

        <View className="px-6 mt-6">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-white text-xl font-semibold">Pick a vibe</Text>
            <Ionicons name="sparkles-outline" size={22} color="white" />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
            {categories.map((label) => (
              <StoryPill key={label} label={label} active={selectedCategory === label} onPress={() => setSelectedCategory(label)} />
            ))}
          </ScrollView>
        </View>

        <View className="px-6 mt-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-white text-xl font-semibold">Curated for {selectedCategory}</Text>
            <Text className="text-white/60 text-sm">Shuffle</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {curatedList.map((story) => (
              <StoryCard key={story.slug} story={story} onPress={() => togglePlay(story)} />
            ))}
          </ScrollView>
        </View>

        <View className="px-6 mt-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-white text-xl font-semibold">Library</Text>
            <Text className="text-white/60 text-sm">New</Text>
          </View>
          <View className="bg-white/5 rounded-3xl p-4">
            {storyManifest.map((story) => (
              <ListTile key={story.slug} story={story} onPress={() => togglePlay(story)} playing={isPlayingStory(story)} />
            ))}
          </View>
        </View>
      </ScrollView>

      {currentStory && (
        <View className="absolute left-4 right-4 bottom-6 bg-white/10 border border-white/15 rounded-3xl p-4">
          <View className="flex-row items-center">
            <Image source={currentStory.cover} className="h-14 w-14 rounded-2xl mr-4" />
            <View className="flex-1">
              <Text className="text-white font-semibold" numberOfLines={1}>{currentStory.title}</Text>
              <Text className="text-white/70 text-xs" numberOfLines={1}>{progressText}</Text>
            </View>
            <TouchableOpacity disabled={isLoading} onPress={() => togglePlay(currentStory)} className="h-12 w-12 rounded-full bg-white items-center justify-center">
              <Ionicons name={playbackStatus?.isPlaying ? 'pause' : 'play'} size={20} color="#0c1226" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

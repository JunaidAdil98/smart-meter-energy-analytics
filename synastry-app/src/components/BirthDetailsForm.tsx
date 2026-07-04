import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Card } from "@/components/Card";
import { colors, spacing, typography } from "@/lib/theme";
import { formatCityLabel, searchCities, type CitySuggestion } from "@/lib/geocoding";
import type { BirthDetails } from "@/types/astrology";

export type BirthDetailsFormValue = BirthDetails;

interface Props {
  value: Partial<BirthDetailsFormValue>;
  onChange: (value: Partial<BirthDetailsFormValue>) => void;
  nameValue?: string;
  onNameChange?: (name: string) => void;
}

function formatDate(d: Date) {
  return d.toISOString().slice(0, 10);
}
function formatTime(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function BirthDetailsForm({ value, onChange, nameValue, onNameChange }: Props) {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [cityQuery, setCityQuery] = useState(value.birthCity ?? "");
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const timeKnown = value.birthTime !== null && value.birthTime !== undefined;

  const dateObj = value.birthDate ? new Date(`${value.birthDate}T00:00:00Z`) : new Date(2000, 0, 1);
  const timeObj = value.birthTime
    ? new Date(`2000-01-01T${value.birthTime}:00`)
    : new Date(2000, 0, 1, 12, 0);

  async function handleCityQueryChange(text: string) {
    setCityQuery(text);
    if (text.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    setSearching(true);
    try {
      const results = await searchCities(text);
      setSuggestions(results);
    } finally {
      setSearching(false);
    }
  }

  function selectCity(city: CitySuggestion) {
    setCityQuery(formatCityLabel(city));
    setSuggestions([]);
    onChange({
      ...value,
      birthCity: formatCityLabel(city),
      birthLat: city.latitude,
      birthLng: city.longitude,
      birthTz: city.timezone,
    });
  }

  return (
    <View style={{ gap: spacing(4) }}>
      {onNameChange && (
        <Card>
          <Text style={styles.label}>NAME</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Jordan"
            placeholderTextColor={colors.textMuted}
            value={nameValue}
            onChangeText={onNameChange}
          />
        </Card>
      )}

      <Card>
        <Text style={styles.label}>BIRTH DATE</Text>
        <Pressable onPress={() => setShowDatePicker(true)}>
          <Text style={styles.pickerValue}>{value.birthDate ?? "Select a date"}</Text>
        </Pressable>
        {showDatePicker && (
          <DateTimePicker
            value={dateObj}
            mode="date"
            display="spinner"
            maximumDate={new Date()}
            onChange={(_, selected) => {
              setShowDatePicker(false);
              if (selected) onChange({ ...value, birthDate: formatDate(selected) });
            }}
          />
        )}
      </Card>

      <Card>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>EXACT BIRTH TIME</Text>
          <Switch
            value={timeKnown}
            onValueChange={(known) => onChange({ ...value, birthTime: known ? formatTime(timeObj) : null })}
            trackColor={{ true: colors.accent, false: colors.border }}
          />
        </View>
        {timeKnown ? (
          <>
            <Pressable onPress={() => setShowTimePicker(true)}>
              <Text style={styles.pickerValue}>{value.birthTime ?? "Select a time"}</Text>
            </Pressable>
            {showTimePicker && (
              <DateTimePicker
                value={timeObj}
                mode="time"
                display="spinner"
                onChange={(_, selected) => {
                  setShowTimePicker(false);
                  if (selected) onChange({ ...value, birthTime: formatTime(selected) });
                }}
              />
            )}
          </>
        ) : (
          <Text style={styles.helperText}>
            No problem — we'll skip your rising sign and houses, and focus your reading on Sun, Moon, and planets.
            Add the time later for your full chart.
          </Text>
        )}
      </Card>

      <Card>
        <Text style={styles.label}>BIRTH CITY</Text>
        <Text style={styles.helperText}>Used only to calculate your chart — never shared.</Text>
        <TextInput
          style={styles.input}
          placeholder="Start typing a city..."
          placeholderTextColor={colors.textMuted}
          value={cityQuery}
          onChangeText={handleCityQueryChange}
        />
        {searching && <ActivityIndicator style={{ marginTop: spacing(2) }} color={colors.accent} />}
        {suggestions.length > 0 && (
          <FlatList
            data={suggestions}
            keyExtractor={(item) => String(item.id)}
            style={styles.suggestionList}
            renderItem={({ item }) => (
              <Pressable style={styles.suggestionRow} onPress={() => selectCity(item)}>
                <Text style={styles.suggestionText}>{formatCityLabel(item)}</Text>
              </Pressable>
            )}
          />
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...typography.label, color: colors.textMuted, marginBottom: spacing(2) },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing(2),
  },
  pickerValue: { ...typography.subtitle, color: colors.textPrimary, paddingVertical: spacing(2) },
  helperText: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing(1) },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  suggestionList: { maxHeight: 180, marginTop: spacing(2) },
  suggestionRow: {
    paddingVertical: spacing(2.5),
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  suggestionText: { ...typography.body, color: colors.textPrimary },
});

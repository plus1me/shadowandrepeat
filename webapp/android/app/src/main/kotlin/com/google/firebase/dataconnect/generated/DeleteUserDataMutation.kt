
@file:Suppress(
  "KotlinRedundantDiagnosticSuppress",
  "PropertyName",
  "MayBeConstant",
  "RedundantVisibilityModifier",
  "RedundantCompanionReference",
  "RemoveEmptyClassBody",
  "SpellCheckingInspection",
  "unused",
)

package com.google.firebase.dataconnect.generated



public interface DeleteUserDataMutation :
    com.google.firebase.dataconnect.generated.GeneratedMutation<
      ExampleConnector,
      DeleteUserDataMutation.Data,
      Unit
    >
{
  

  
    @kotlinx.serialization.Serializable
  public data class Data(
  
    val listItem_delete: ListItemKey?,
  
    val userProgress_delete: UserProgressKey?,
  
    val word_delete: WordKey?,
  
    val wordList_delete: WordListKey?,
  
    val user_delete: UserKey?,
  
  ) {
    
    
  }
  

  public companion object {
    public val operationName: String = "DeleteUserData"

    public val dataDeserializer: kotlinx.serialization.DeserializationStrategy<Data> =
      kotlinx.serialization.serializer()

    public val variablesSerializer: kotlinx.serialization.SerializationStrategy<Unit> =
      kotlinx.serialization.serializer()
  }
}

public fun DeleteUserDataMutation.ref(
  
): com.google.firebase.dataconnect.MutationRef<
    DeleteUserDataMutation.Data,
    Unit
  > =
  ref(
    
      Unit
    
  )

public suspend fun DeleteUserDataMutation.execute(

  

  ): com.google.firebase.dataconnect.MutationResult<
    DeleteUserDataMutation.Data,
    Unit
  > =
  ref(
    
  ).execute()


